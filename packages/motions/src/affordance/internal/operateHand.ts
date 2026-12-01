import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTarget } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanReach as AutoMovieMotionHumanReachCheck } from "../../compose/internal/AutoMovieMotionHumanReach";
import { motionHumanBendPreparation } from "../../compose/internal/motionHumanBendPreparation";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { HumanHandTarget } from "../../posture/internal/HumanHandTarget";
import { operateInsert } from "./operateInsert";
import { operateState } from "./operateState";

/*
 * Prepare an operation's original hand geometry for its actual arm targets and
 * the lean's wrist-only reach observations.
 * Parameter context: The unchanged operation, canonical body and actual film start.
 * Parameter props: The fixed initial place, optional actual
 * articulation/hinge/tool, and original stroke clock.
 * Returns: Full current arm targets and world-metre wrist points from the
 * actual posture and stroke progress, an articulated part read at the
 * action-relative second given, else at the progress's stroke time.
 */
export function operateHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  props: IOperateHandProps,
): IOperateHandResult {
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism =
    context.params.kind;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  if (mechanism.kind === "insert") {
    const insertion: ReturnType<typeof operateInsert.prepareMoving> =
      operateInsert.prepareMoving(
        context,
        mechanism,
        props.inserted!,
        props.place,
      );
    return {
      target: insertion.target,
      wrist: (
        posture: IAutoMovieMotionHumanPosture,
        progress: number,
      ): IAutoMovieVector3 => insertion.wrist(posture, progress).point,
    };
  }
  const options: IAutoMovieMotionHumanTarget.IHand = {
    surface: mechanism.kind === "button" ? "indexTip" : "grip",
    shape: mechanism.kind === "button" ? "point" : "relaxed",
    curl: mechanism.kind === "button" ? 0 : 40,
  };
  // A rigid prop's part moves by the mechanism's own geometry, prepared once
  // for the plan; an articulated one is posed by the prop.
  const rigid: ReturnType<typeof operateState.prepare> | undefined =
    props.part === undefined
      ? operateState.prepare(mechanism, props.place, props.hinge)
      : undefined;
  // A knob on a crank's arm spins free on its pin as the arm carries it
  // round the axle, so the hand keeps its attitude and only orbits; a knob
  // turned in place rolls the hand with it.
  const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined = props.part;
  const crank: boolean =
    part !== undefined &&
    (context.prop(part.prop).prop.affordances ?? []).some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === part.articulation && a.kind === "crank",
    );
  const rolls: boolean = mechanism.kind === "knob" && !crank;
  const strokeStart: number = props.clock.at("strokeStart");
  const strokeEnd: number = props.clock.at("strokeEnd");
  // The hand's target rows, the surface's offset read once.
  const emit: ReturnType<typeof AutoMovieMotionHumanArmTarget.prepareTarget> =
    AutoMovieMotionHumanArmTarget.prepareTarget(
      context.body,
      side,
      options.surface!,
      options.shape!,
    );

  // Every part query retains the original adjacent-float inverse, including
  // runtime queries: progress can map multiple seconds to the same value.
  function reached(progress: number): number {
    let lo: number = strokeStart;
    let hi: number = strokeEnd;
    if (progress <= 0) return lo;
    if (progress >= 1) return hi;
    for (;;) {
      const mid: number = (lo + hi) / 2;
      if (mid === lo || mid === hi) return mid;
      if (props.clock.progress("strokeStart", "strokeEnd", mid) < progress)
        lo = mid;
      else hi = mid;
    }
  }
  function frame(
    posture: IAutoMovieMotionHumanPosture,
    progress: number,
    seconds?: number,
  ): IOperateHandFrame {
    const now: ReturnType<typeof operateState.at> =
      props.part === undefined
        ? rigid!(progress)
        : {
            // At an actual second the part is where it is then, so a reach to a
            // moving part intercepts it; a plan-time read takes its stroke time.
            ...props.part.place(
              progress,
              context.start + (seconds ?? reached(progress)),
            ),
            roll:
              rolls && mechanism.kind === "knob"
                ? mechanism.turn * progress
                : 0,
          };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const ahead: IAutoMovieVector3 = HumanFrame.point(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      { x: 0, y: 0, z: 1 },
    );

    // Handles on upright faces take the original overhand orientation;
    // the knob's centred roll acts before its actual elbow is selected.
    const upright: boolean =
      mechanism.kind !== "button" && Math.abs(now.normal.y) < props.upright;
    const spin: ReturnType<typeof AutoMovieEngineQuaternion.fromAxisAngle> =
      AutoMovieEngineQuaternion.fromAxisAngle(
        now.normal,
        mechanism.kind !== "knob"
          ? 0
          : (upright ? (side === "left" ? 90 : -90) : 0) +
              (rolls ? mechanism.turn / 2 - now.roll : 0),
      );
    // A flat button's face has no tangent in the direction of world up.
    const flat: boolean = mechanism.kind === "button" && flatButton(now.normal);
    return {
      place: upright
        ? {
            point: now.point,
            normal: AutoMovieEngineQuaternion.rotateVector(spin, up),
          }
        : now,
      forward:
        mechanism.kind === "button"
          ? flat
            ? ahead
            : up
          : upright
            ? AutoMovieEngineQuaternion.rotateVector(
                spin,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.normalize(
                    AutoMovieEngineVector3.cross(up, now.normal),
                  ),
                  side === "left" ? 1 : -1,
                ),
              )
            : mechanism.kind === "knob"
              ? AutoMovieEngineQuaternion.rotateVector(spin, ahead)
              : AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieEngineQuaternion.fromAxisAngle(
                    up,
                    side === "left" ? -90 : 90,
                  ),
                  ahead,
                ),
    };
  }
  if (
    rigid !== undefined &&
    (mechanism.kind === "button" || mechanism.kind === "slider")
  ) {
    const axis: IAutoMovieVector3 = rigid(0).normal;
    // The goal's point translates, while a facing button's or an upright
    // slider's hand orientation depends only on the rigid part.
    if (
      mechanism.kind === "button"
        ? !flatButton(axis)
        : Math.abs(axis.y) < props.upright
    ) {
      const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
      const fixed: IOperateHandFrame = frame(entry, 0);
      const contact: IAutoMovieMotionHumanTarget.IHand = {
        ...options,
        forward: fixed.forward,
      };
      const wrist: ReturnType<ReturnType<typeof HumanHandTarget.prepareFrame>> =
        HumanHandTarget.prepareFrame(
          context.body,
          side,
          fixed.place.normal,
          contact,
        )(entry);
      // The elbow's hint solved at the stroke's knots, not at every sample.
      const elbow: operateHand.Bend = operateHand.bend(
        context,
        side,
        (progress: number) => {
          const placed: IAutoMovieMotionHumanHand.IWrist = wrist.place(
            rigid(progress).point,
          );
          return { wrist: placed.point, rotation: placed.rotation };
        },
      );
      return {
        target: (posture, progress) => {
          const point: IAutoMovieVector3 = rigid(progress).point;
          return emit({
            point,
            rotation: wrist.rotation,
            bend: elbow(posture, progress, wrist.place(point).point),
            ...(contact.curl === undefined ? {} : { curl: contact.curl }),
          });
        },
        wrist: (_posture, progress) => wrist.place(rigid(progress).point).point,
      };
    }
  }
  const hand: ReturnType<typeof HumanHandTarget.prepareMoving> =
    HumanHandTarget.prepareMoving(context.body, side, options);
  // The elbow's hint solved at the stroke's knots on the entry posture, the
  // part read at its stroke time, not at every sample.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const elbow: operateHand.Bend = operateHand.bend(
    context,
    side,
    (progress: number) => {
      const current: ReturnType<typeof frame> = frame(entry, progress);
      const turned: ReturnType<typeof hand.frame> = hand.frame(
        entry,
        current.place.normal,
        current.forward,
      );
      return {
        wrist: turned.place(current.place.point).point,
        rotation: turned.rotation,
      };
    },
  );
  return {
    target: (
      posture: IAutoMovieMotionHumanPosture,
      progress: number,
      seconds?: number,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const current: ReturnType<typeof frame> = frame(
        posture,
        progress,
        seconds,
      );
      const turned: ReturnType<typeof hand.frame> = hand.frame(
        posture,
        current.place.normal,
        current.forward,
      );
      return emit({
        point: current.place.point,
        rotation: turned.rotation,
        bend: elbow(posture, progress, turned.place(current.place.point).point),
        ...(options.curl === undefined ? {} : { curl: options.curl }),
      });
    },
    wrist: (
      posture: IAutoMovieMotionHumanPosture,
      progress: number,
      seconds?: number,
    ): IAutoMovieVector3 => {
      const current: ReturnType<typeof frame> = frame(
        posture,
        progress,
        seconds,
      );
      return hand.wrist(posture, current.place, current.forward).point;
    },
  };
}

export namespace operateHand {
  /*
   * The elbow's hint at a sample: the posture beneath, the stroke's progress
   * and the wrist the hand takes there.
   */
  export type Bend = (
    posture: IAutoMovieMotionHumanPosture,
    progress: number,
    wrist: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /*
   * The least intervals of progress the elbow's knots are refined to.
   */
  export const FINEST: number = 1 / 64;

  /*
   * A stroke's default elbow hint, prepared at its knots and sampled between
   * them. Each knot runs the default elbow ranking once
   * (`motionHumanBendPreparation.defaultBend`, the least-strain legal elbow
   * `AutoMovieMotionHumanBend.solve` sweeps for) on the entry posture, the
   * wrist and hand turn the stroke asks at that progress. Its place is kept in
   * the arm's own frame: along the line from the shoulder to the wrist, toward
   * the world's down square to that line, and across both, so a sample
   * rebuilds it from its own shoulder (the trunk's closed form,
   * `AutoMovieMotionHumanReach.prepareCheck`) and wrist, following a lean or
   * a moving part without a sweep. The knots are the stroke's ends, and between
   * two knots the middle is solved and added only where the hint carried
   * linearly there misses the solved one by more than the arm planner's
   * tolerance (`HumanArmTrajectoryTerms.TOLERANCE`; AutoKnots, Vitenti et al.
   * 2024), down to `FINEST`, as `AutoMovieMotionHumanBend.track` keeps an
   * arm's elbow at knots in place of one cold solve per evaluated second.
   * Parameter context: The operation's context.
   * Parameter side: The hand.
   * Parameter at: The wrist and the hand's turn on the entry posture at a
   * progress.
   * Returns: The hint at a sample, world metres.
   */
  export function bend(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    at: (progress: number) => {
      wrist: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
    },
  ): Bend {
    const body: IAutoMovieMotionHumanBody = context.body;
    const check: ReturnType<
      typeof AutoMovieMotionHumanReachCheck.prepareCheck
    > = AutoMovieMotionHumanReachCheck.prepareCheck(body, `${side}Arm`);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const tolerance: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;
    // The elbow's place in the arm's frame on a posture with a wrist.
    function local(
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieVector3,
      elbow: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const frame: IArmFrame = armFrame(check(posture, wrist).root, wrist);
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        elbow,
        frame.shoulder,
      );
      return {
        x: AutoMovieEngineVector3.dot(offset, frame.along),
        y: AutoMovieEngineVector3.dot(offset, frame.down),
        z: AutoMovieEngineVector3.dot(offset, frame.across),
      };
    }
    function world(
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieVector3,
      place: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const frame: IArmFrame = armFrame(check(posture, wrist).root, wrist);
      return AutoMovieEngineVector3.add(
        frame.shoulder,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(frame.along, place.x),
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(frame.down, place.y),
            AutoMovieEngineVector3.scale(frame.across, place.z),
          ),
        ),
      );
    }
    function solved(progress: number): IKnot {
      const asked: {
        wrist: IAutoMovieVector3;
        rotation: IAutoMovieQuaternion;
      } = at(progress);
      const elbow: IAutoMovieVector3 = motionHumanBendPreparation.defaultBend({
        body,
        posture: entry,
        side,
        point: asked.wrist,
        rotation: asked.rotation,
        fallback: "hang",
      });
      return {
        progress,
        wrist: asked.wrist,
        elbow,
        place: local(entry, asked.wrist, elbow),
      };
    }
    const knots: IKnot[] = [solved(0), solved(1)];
    function refine(a: IKnot, b: IKnot): IKnot[] {
      if (b.progress - a.progress <= FINEST) return [];
      const middle: IKnot = solved((a.progress + b.progress) / 2);
      const carried: IAutoMovieVector3 = world(
        entry,
        middle.wrist,
        AutoMovieEngineVector3.lerp(a.place, b.place, 0.5),
      );
      if (AutoMovieEngineVector3.distance(carried, middle.elbow) <= tolerance)
        return [];
      return [...refine(a, middle), middle, ...refine(middle, b)];
    }
    knots.splice(1, 0, ...refine(knots[0]!, knots[1]!));
    return (
      posture: IAutoMovieMotionHumanPosture,
      progress: number,
      wrist: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const p: number = Math.min(1, Math.max(0, progress));
      let i: number = 1;
      while (i < knots.length - 1 && knots[i]!.progress < p) ++i;
      const a: IKnot = knots[i - 1]!;
      const b: IKnot = knots[i]!;
      const share: number =
        b.progress > a.progress
          ? (p - a.progress) / (b.progress - a.progress)
          : 0;
      return world(
        posture,
        wrist,
        AutoMovieEngineVector3.lerp(a.place, b.place, share),
      );
    };
  }

  /*
   * An elbow solved at a knot: the progress, the wrist, the elbow's place in
   * the world and in the arm's frame on the entry posture.
   */
  interface IKnot {
    progress: number;
    wrist: IAutoMovieVector3;
    elbow: IAutoMovieVector3;
    place: IAutoMovieVector3;
  }
}

/*
 * The arm's frame of a shoulder and a wrist: the line between them, the
 * world's down square to it (the posture's forward where the line is upright)
 * and the direction across both.
 */
interface IArmFrame {
  shoulder: IAutoMovieVector3;
  along: IAutoMovieVector3;
  down: IAutoMovieVector3;
  across: IAutoMovieVector3;
}

function armFrame(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
): IArmFrame {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(wrist, shoulder),
  );
  const below: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  let down: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    below,
    AutoMovieEngineVector3.scale(
      along,
      AutoMovieEngineVector3.dot(below, along),
    ),
  );
  if (AutoMovieEngineVector3.length(down) < 1e-6)
    down = AutoMovieEngineVector3.subtract(
      { x: 0, y: 0, z: 1 },
      AutoMovieEngineVector3.scale(along, along.z),
    );
  down = AutoMovieEngineVector3.normalize(down);
  return {
    shoulder,
    along,
    down,
    across: AutoMovieEngineVector3.cross(along, down),
  };
}

/* A flat button reads the actual heading for its forward direction. */
function flatButton(normal: IAutoMovieVector3): boolean {
  return Math.hypot(normal.x, normal.z) < 1e-9;
}

/*
 * The record of `IOperateHandFrame`'s site.
 */
type IOperateHandFrame = {
  place: IOperateHandFramePlace;
  forward: IAutoMovieVector3;
};

/*
 * The record of `IOperateHandFramePlace`'s site.
 */
type IOperateHandFramePlace = {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
};

/*
 * The record of `IOperateHandResult`'s site.
 */
type IOperateHandResult = {
  target: (
    posture: IAutoMovieMotionHumanPosture,
    progress: number,
    seconds?: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    progress: number,
    seconds?: number,
  ) => IAutoMovieVector3;
};

/*
 * The record of `IOperateHandProps`'s site.
 */
type IOperateHandProps = {
  clock: IAutoMovieMotionClock;
  place: ReturnType<IAutoMovieMotionHumanActionContext["aim"]>;
  part: IAutoMovieMotionHumanOperateDrive.IPart | undefined;
  hinge: IAutoMovieMotionHumanOperateDrive.IHinge | undefined;
  inserted: IAutoMovieMotionHumanStrikingHeld.ITool | undefined;
  upright: number;
};
