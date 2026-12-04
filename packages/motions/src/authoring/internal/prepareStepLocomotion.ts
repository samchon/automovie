import { AutoMovieEngineGravity, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../internal/action-channels/motionHumanChannel";
import { prepareMotionIntervalProgress } from "../../internal/phase-clock/prepareMotionIntervalProgress";
import { WALK_FACING_BACKWARD } from "../../internal/locomotion/WALK_FACING_BACKWARD";
import { WALK_FROUDE } from "../../internal/gait-admission/WALK_FROUDE";
import { planHumanGait } from "../../internal/gait-admission/planHumanGait";
import { runGait } from "../../internal/gait-admission/runGait";
import { walkWalking } from "../../internal/locomotion/walkWalking";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_GAIT_SNEAK } from "../../internal/locomotion/HumanGait";
import { prepareHumanGaitSneaking } from "../../internal/locomotion/prepareHumanGaitSneaking";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanVariation } from "../AutoMovieMotionHumanVariation";
import { placeStepLocomotion } from "./placeStepLocomotion";
import { prepareStepLocomotionTurn } from "./prepareStepLocomotionTurn";
import { prepareStepMedium } from "./prepareStepMedium";

export namespace prepareStepLocomotion {
  /** The stepped schedule in seconds relative to its opening. */
  export interface IStepLocomotion {
    end: number;
    stages: readonly placeStepLocomotion.IStepLocomotionStage[];
    profile?: IAutoMovieMotionHumanVariationProfiled;
  }

  /**
   * Prepare the stepped variants of Step.locomote. An ordinary walk uses the
   * existing walk command.
   *
   * Holden's Motion-Matching (57b7250, controller.cpp, desired_velocity_update
   * and desired_rotation_update) uses separate travel and facing requests.
   * For a reversal from rest at a waypoint, use the shared step-turn gait:
   * Hase and Stein (1999), doi:10.1152/jn.1999.81.6.2914, Fig. 9.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
    opening?: number,
  ): IStepLocomotion | undefined {
    const { root, yaw }: typeof context.entry.posture = context.entry.posture;
    const origin: IAutoMovieVector3 = walkOrigin(context.entry);
    const route: readonly IRouteLeg[] = splitRoute(origin, props.path ?? []);
    const first: IAutoMovieVector3 | undefined = route[0]?.via[0] ?? route[0]?.to;
    admitOptions(props);
    const moving: boolean = props.entry === "moving";
    const authoredFacing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"] = props.facing;
    const alongPath: boolean = authoredFacing === undefined || authoredFacing === "path";
    const ordinary: boolean = alongPath && props.face === undefined &&
      (first === undefined || Math.abs(AutoMovieEngineMath.wrapDegrees(heading(origin, first) - yaw)) <= 90);
    // Existing staged walk consumers supply a fixed yaw or arrival heading.
    // Keep their original timing law for a single travelling leg.
    const fixedWalk: boolean = props.ground === undefined && first !== undefined &&
      (authoredFacing === undefined || authoredFacing === "path" ||
        authoredFacing.type === "yaw" || authoredFacing.type === "world") &&
      (!alongPath || props.face !== undefined);
    let fixedGroundWalk: boolean = false;
    if (
      props.ground !== undefined && first !== undefined && route[0]?.via.length === 0 &&
      props.face === undefined && authoredFacing !== undefined && authoredFacing !== "path" &&
      authoredFacing.type === "yaw"
    ) {
      const travel: number = heading(origin, first);
      fixedGroundWalk =
        Math.abs(AutoMovieEngineMath.wrapDegrees(travel - yaw)) < 90 &&
        Math.abs(AutoMovieEngineMath.wrapDegrees(travel - authoredFacing.yaw)) < 90;
    }
    if (
      props.mode === "walk" &&
      !moving &&
      props.turn === undefined &&
      props.profile === undefined &&
      (props.medium?.length ?? 0) === 0 &&
      route.length <= 1 &&
      (ordinary || fixedWalk || fixedGroundWalk)
    )
      return undefined;
    if (props.ground !== undefined)
      throw unsupported("ground", null, "walk from rest to rest facing the path, or give one destination ahead of both the entry and fixed yaw");

    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    const certify: ReturnType<typeof prepareStepLocomotionTurn.prepare> | undefined =
      moving
        ? prepareStepLocomotionTurn.prepare(context, first, opening ?? 0)
        : undefined;
    if (!moving) AutoMovieMotionHumanEntry.planted(context);
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (contact): boolean =>
          (contact.part === "leftFoot" || contact.part === "rightFoot") &&
          contact.support.kind !== "ground",
      );
    if (support !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: support.support.kind,
        reason: `the ${support.part} bears on a ${support.support.kind}`,
        fix: "enter standing on a level floor",
      });
    const facing: Facing = prepareFacing(props, yaw);
    const face: number | undefined =
      props.face ??
      (first === undefined ? atPoint(facing, root, yaw) : undefined);
    if (first === undefined && face === undefined)
      throw unsupported("path", null, "supply a path for the gait to travel");
    if (
      first === undefined &&
      AutoMovieEngineMath.wrapDegrees(face! - yaw) === 0
    )
      return { end: 0, stages: [] };

    const profile: IAutoMovieMotionHumanVariationProfiled | undefined =
      props.profile === undefined
        ? undefined
        : AutoMovieMotionHumanVariation.profile(context, props.profile);
    const gait: IAutoMovieMotionHumanWalkGait = travelGait(
      context,
      props,
      profile,
    );
    const turning: IAutoMovieMotionHumanWalkGait =
      gait.swing <= 1 ? gait : walkWalking(WALK_FROUDE.normal);
    const through: ReturnType<typeof prepareStepMedium> =
      prepareStepMedium(context, props.medium ?? []);
    const stages: placeStepLocomotion.IStepLocomotionStage[] = [];
    const offset: number = context.offset + (opening ?? 0);
    const successor: ReturnType<typeof placeStepLocomotion.prepareStepLocomotionEntry> | undefined =
      route.length > 1
        ? placeStepLocomotion.prepareStepLocomotionEntry(context.body)
        : undefined;
    let entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
    let at: number = 0;
    function stage(
      params: IAutoMovieMotionHumanWalkParams,
      pattern: IAutoMovieMotionHumanWalkGait,
      lead?: AutoMovieHumanSide,
    ): placeStepLocomotion.IStepLocomotionStage {
      const from: IAutoMovieVector3 = walkOrigin(entry);
      const medium: ReturnType<typeof through> = through(
        pattern,
        from,
        params.to === entry.posture.root ? from : (params.via?.[0] ?? params.to),
      );
      const gaitPlan: IAutoMovieMotionHumanActionPlan = medium.apply(planHumanGait(
        {
          ...context,
          entry,
          offset: offset + at,
          params: {
            ...params,
            ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
            ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
            ...(props.stride === undefined ? {} : { stride: props.stride }),
          },
        },
        { gait: medium.gait },
        lead,
      ));
      const plan: IAutoMovieMotionHumanActionPlan = enterGait(gaitPlan, entry);
      const firstStage: boolean = stages.length === 0;
      if (firstStage) certify?.(plan);
      const result: placeStepLocomotion.IStepLocomotionStage = {
        start: at,
        plan,
        ...(firstStage && moving ? { moving: true } : {}),
      };
      stages.push(result);
      at += plan.end;
      return result;
    }
    if (first === undefined) stage({ to: root, face: face! }, turning, props.lead);
    for (const [index, leg] of route.entries()) {
      const next: IRouteLeg | undefined = route[index + 1];
      const travelled: placeStepLocomotion.IStepLocomotionStage = stage(
        {
          to: leg.to,
          via: leg.via,
          ...(facing === undefined ? {} : { facing }),
          ...(next !== undefined || face === undefined ? {} : { face }),
        },
        gait,
        index === 0 ? props.lead : undefined,
      );
      if (next === undefined) continue;
      entry = successor!(entry, travelled.plan, offset + at);
      if (facing === undefined) {
        const from: IAutoMovieVector3 = walkOrigin(entry);
        const toward: IAutoMovieVector3 = next.via[0] ?? next.to;
        if (from.x !== toward.x || from.z !== toward.z) {
          const turned: placeStepLocomotion.IStepLocomotionStage = stage(
            { to: entry.posture.root, face: heading(from, toward) },
            turning,
          );
          entry = successor!(entry, turned.plan, offset + at);
        }
      }
    }
    return { end: at, stages, ...(profile === undefined ? {} : { profile }) };
  }

  type Facing = IAutoMovieMotionHumanWalkParams["facing"];

  interface IRouteLeg {
    to: IAutoMovieVector3;
    via: IAutoMovieVector3[];
  }

  /** Continue the entered upper-body pose through the gait's initiation. */
  function enterGait(
    plan: IAutoMovieMotionHumanActionPlan,
    entry: IAutoMovieMotionHumanEntryState,
  ): IAutoMovieMotionHumanActionPlan {
    const release: number = plan.events.find(({ name }) => /ToeOff\d+$/.test(name))?.time ?? 0;
    const initiated: (t: number) => number = prepareMotionIntervalProgress(
      0,
      release,
    );
    const passive: AutoMovieMotionHumanChannel[] = ["head"];
    for (const side of ["left", "right"] as const)
      if (!plan.hands?.includes(side) && !plan.contacts.some(({ part }) => part === `${side}Hand`))
        passive.push(`${side}Hand`);
    function bind(
      read: IAutoMovieMotionHumanActionPlan.Read,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const held: IAutoMovieMotionHumanPosture["joints"] = {};
      const arms: IEnteredArm[] = [];
      for (const joint of entry.pose.joints) {
        const channel: AutoMovieMotionHumanChannel = motionHumanChannel(
          joint.bone,
        );
        if (channels !== undefined && !channels.includes(channel)) continue;
        const angles: IEnteredArm["angles"] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
        if (passive.includes(channel)) held[joint.bone] = angles;
        else if (channel === "leftArm" || channel === "rightArm")
          arms.push({ bone: joint.bone, angles });
      }
      if (Object.keys(held).length === 0 && arms.length === 0) return read;
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
          ...held,
        };
        if (t < release && arms.length !== 0) {
          const share: number = initiated(t);
          for (const { bone, angles } of arms) {
            const to: IEnteredArm["angles"] = posture.joints[bone] ?? [0, 0, 0];
            joints[bone] = [
              angles[0] + share * (to[0] - angles[0]),
              angles[1] + share * (to[1] - angles[1]),
              angles[2] + share * (to[2] - angles[2]),
            ];
          }
        }
        return { ...posture, joints };
      };
    }
    return {
      ...plan,
      posture: bind(plan.posture),
      preparePosture: (channels) =>
        bind(plan.preparePosture?.(channels) ?? plan.posture, channels),
    };
  }

  /** An arm joint and its committed angles at the gait join, in degrees. */
  interface IEnteredArm {
    bone: AutoMovieHumanoidBone;
    angles: readonly [number, number, number];
  }

  /** The level gait starts its floor path at the standing ankle midpoint. */
  function walkOrigin(entry: IAutoMovieMotionHumanEntryState): IAutoMovieVector3 {
    const { left, right }: IAutoMovieMotionHumanEntryState["feet"] = entry.feet;
    return {
      x: (left.ankle.x + right.ankle.x) / 2,
      y: 0,
      z: (left.ankle.z + right.ankle.z) / 2,
    };
  }

  /** Keep ordinary bends in one gait and give an opposing leg its own start. */
  function splitRoute(
    origin: IAutoMovieVector3,
    path: readonly IAutoMovieVector3[],
  ): IRouteLeg[] {
    const points: IAutoMovieVector3[] = [origin];
    for (const point of path) {
      const before: IAutoMovieVector3 = points.at(-1)!;
      if (before.x !== point.x || before.z !== point.z) points.push(point);
    }
    if (points.length === 1) return [];
    const legs: IRouteLeg[] = [];
    let from: number = 1;
    for (let i: number = 1; i + 1 < points.length; ++i) {
      const a: IAutoMovieVector3 = points[i - 1]!;
      const b: IAutoMovieVector3 = points[i]!;
      const c: IAutoMovieVector3 = points[i + 1]!;
      if ((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z) >= 0) continue;
      legs.push({ to: b, via: points.slice(from, i) });
      from = i + 1;
    }
    legs.push({ to: points.at(-1)!, via: points.slice(from, -1) });
    return legs;
  }

  /** Bind a fixed facing independently of the route. */
  function prepareFacing(
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
    yaw: number,
  ): Facing {
    const facing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"] = props.facing;
    if (facing === undefined || facing === "path")
      return props.mode === "backpedal" ? { type: "yaw", yaw } : undefined;
    if (facing.type === "yaw") return facing;
    if (facing.type === "world")
      return { type: "toward", toward: facing.transform.position };
    throw unsupported("facing", facing.type, "use a fixed yaw or world point");
  }

  /** Facing for a turn without translation. */
  function atPoint(
    facing: Facing,
    root: IAutoMovieVector3,
    yaw: number,
  ): number | undefined {
    if (facing === undefined) return undefined;
    if (facing.type === "yaw") return facing.yaw;
    const point: IAutoMovieVector3 = facing.toward;
    return root.x === point.x && root.z === point.z
      ? yaw
      : heading(root, point);
  }

  /** Horizontal heading about +Y in degrees. */
  function heading(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
    return (Math.atan2(to.x - from.x, to.z - from.z) * 180) / Math.PI;
  }

  /** Select the existing walking or running gait at the body's requested pace. */
  function travelGait(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
    profile: IAutoMovieMotionHumanVariationProfiled | undefined,
  ): IAutoMovieMotionHumanWalkGait {
    const pace: IAutoMovieMotionHumanStep.IMeasureLocomote["speed"] = props.speed;
    const gL: number =
      AutoMovieEngineGravity.STANDARD * context.body.measure.hipHeight;
    const running: IAutoMovieMotionHumanWalkGait = runGait(
      pace === "slow" ? "jog" : pace === "fast" ? "sprint" : "run",
    );
    const reverse: boolean = props.mode === "backpedal";
    const share: number = reverse ? WALK_FACING_BACKWARD : 1;
    // The forward walk-to-run transition is Fr = 0.5 (Alexander 1984).
    // walkFacing applies the same directional share to speed and step length.
    const walkLimit: number = Math.sqrt(gL * 0.5) * share;
    const run: boolean =
      props.mode === "run" ||
      (reverse && typeof pace === "number" && pace > walkLimit);
    const walking: IAutoMovieMotionHumanWalkGait =
      profile?.gait ?? (props.mode === "crouch"
        ? prepareHumanGaitSneaking({ bob: { mean: -HUMAN_GAIT_SNEAK.drop, amplitude: 0 } })
        : walkWalking(WALK_FROUDE[typeof pace === "number" ? "normal" : (pace ?? "normal")]));
    if (typeof pace !== "number") {
      if (run) return running;
      return profile !== undefined && pace !== undefined
        ? {
            ...walking,
            froude: walking.froude * WALK_FROUDE[pace] / WALK_FROUDE.normal,
          }
        : walking;
    }
    const maximum: number = run
      ? Math.sqrt(gL * runGait("sprint").froude) * share
      : walkLimit;
    AutoMovieMotionHumanRefusal.Bound.within(
      "speed",
      pace,
      0,
      maximum,
      "m/s",
      "minimum",
    );
    const froude: number = (pace / share) ** 2 / gL;
    return { ...(run ? running : walking), froude };
  }

  /** Admit the stepping options the existing level gait supports. */
  function admitOptions(props: IAutoMovieMotionHumanStep.IMeasureLocomote): void {
    AutoMovieMotionHumanRefusal.Bound.one("mode", props.mode, [
      "walk",
      "run",
      "backpedal",
      "crouch",
    ]);
    if (props.profile !== undefined && props.mode !== "walk")
      throw unsupported("profile", props.profile.kind, "use the measured profile in walk mode");
    if ((props.medium?.length ?? 0) > 0 && props.mode !== "walk")
      throw unsupported("medium", null, "use walk mode through a medium");
    if (props.turn !== undefined)
      AutoMovieMotionHumanRefusal.Bound.one("turn", props.turn, ["step"]);
    if (props.stop === "moving")
      throw unsupported("stop", "moving", "use a rest boundary");
    if (props.load !== undefined)
      throw unsupported("load", null, "omit load for level locomotion");
  }

  /** Refuse an option with the supported alternative. */
  function unsupported(
    axis: string,
    value: string | null,
    fix: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      reason: `the level stepping gait does not support ${axis} for this route`,
      fix,
    });
  }
}
