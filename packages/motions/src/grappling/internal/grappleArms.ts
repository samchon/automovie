import { prepareHeldHumanTouchOthers } from "../../internal/touch-contact/prepareHeldHumanTouchOthers";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanHandForm } from "../../internal/hand-kinematics/humanHandForm";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareResolveHumanTrunk } from "../../internal/trunk-pose/prepareResolveHumanTrunk";
import { trajectoryArmGoal } from "../../internal/arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerception } from "../../law/internal/HumanPerception";
import {
  prepareHumanHandMovingTarget,
} from "../../posture/internal/prepareHumanHandMovingTarget";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

import { clinch } from "./clinch";

/*
 * The initiator's hands of a staged grapple laid on the partner as one arm
 * trajectory (`trajectoryArmGoal`): the reach from the entry's arm angles to the grip,
 * the grip held on the partner's named moving surface, and the return, planned
 * as one trajectory clear of the partner's other segments, both hands together.
 * Both performers play one authored scene on one clock
 * (`HumanCoupled.grappling`), so the initiator's plan reads the partner where
 * the scene puts the partner at each second, a reaction time behind it on the
 * reach and a feedback delay behind it on the hold: an interception is aimed at
 * where the target will be, by an internal model of its motion (Zago, McIntyre,
 * Senot and Lacquaniti 2009, Exp Brain Res 192:571), and a rehearsed scene's
 * partner is known in advance, as the sumo tachiai's mutual start is. A reach
 * planned on the partner frozen as it was when the reach started kept the hold
 * on a charging or driven partner's old place, a belt grip at the tachiai 0.29
 * m beyond the place the partner had charged to, which no bounded follower can
 * close; the plan reads the scene's partner (`perceived`), so no follower
 * corrects it. The hand lies on the segments of the gripped region's bone and
 * its neighbours (`touchHold.others`). The fingers take the grip's shape on the
 * same envelope. A trajectory per sample was what let an arm flip its branch from
 * one instant to the next (the staged takes' 180-degree upper arm turns).
 * Parameter props: The scene's context, its floor plan, the gripped regions and the
 * grip's clock.
 * Returns: The floor plan with the hands laid on the partner.
 * When a gripping wrist would stand beyond the arm's
 * reach on the hold, or no trajectory meets the trajectory's constraints.
 */
export function grappleArms(
  props: grappleArms.IProps,
): IAutoMovieMotionHumanActionPlan {
  const { context, floor, regions, clock } = props;
  const p: IAutoMovieMotionHumanGrapple.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const reach: number = clock.time("reach");
  const take: number = clock.time("take");
  const release: number = clock.time("release");
  const rest: number = clock.time("rest");
  // The hold's clock in the touch's names, for the partner's colliders.
  const held: IAutoMovieMotionClock = motionClock(floor.end, [
    { name: "ready", time: take },
    { name: "relax", time: release },
  ]);
  const placed: IPlaced[] = [];
  if (regions.left !== undefined)
    placed.push({ side: "left", region: regions.left });
  if (regions.right !== undefined)
    placed.push({ side: "right", region: regions.right });
  const bones: AutoMovieHumanoidBone[] = placed.map(
    ({ region }: IPlaced): AutoMovieHumanoidBone =>
      partner.body.surfaces.regions[region].bone,
  );
  // Both hands on one bone ask for it once.
  const needed: AutoMovieHumanoidBone[] =
    bones.length === 2 && bones[0] === bones[1] ? [bones[0]!] : bones;
  const forms: IAutoMovieMotionHumanPrimitive[] = placed.map(
    ({ side }: IPlaced): IAutoMovieMotionHumanPrimitive =>
      humanHandForm(
        clock,
        side,
        ["reach", "take"],
        ["release", "rest"],
        "flat",
      ),
  );
  const reachable: number = body.measure.upperArm + body.measure.forearm;
  const seen: ReturnType<typeof prepareSeen> = prepareSeen(
    partner,
    needed,
    context.offset,
    take,
    release,
  );

  // One hand's goal on the partner's region at a time: the sleeve hand of the
  // shoulder throw first separates along the material's normal, the offset
  // zero at release and at the end.
  function prepareGoal(
    side: AutoMovieHumanSide,
    region: AutoMovieHumanoidRegion,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal {
    const others: ReturnType<typeof prepareHeldHumanTouchOthers> =
      prepareHeldHumanTouchOthers(context, { subject: p.partner, region }, held);
    const placeOn: ReturnType<typeof clinch.preparePlace> = clinch.preparePlace(
      partner.body,
      region,
      0,
    );
    const palm: ReturnType<typeof prepareHumanHandMovingTarget>["target"] =
      prepareHumanHandMovingTarget(body, side, {
        surface: "palm",
        shape: "flat",
        bend: "forward",
      }).target;
    const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
      prepareHumanArmTargetGoal(body, side);
    const sleeved: boolean = props.sleeve === side;
    const returning: number = rest - release;
    const separation: number = grappleArms.SEPARATION * body.measure.hand;
    // The horizontal tangent of a thigh at its normal, the way a hand's
    // fingers wrap it with the thumb up: one way for each hand.
    const sign: number = side === "left" ? 1 : -1;
    const upperArm: AutoMovieHumanoidBone =
      side === "left" ? "leftUpperArm" : "rightUpperArm";
    const upperArmIndex: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm;
    const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
      prepareResolveHumanTrunk(body, [upperArm]);
    const shoulder: boolean = region.startsWith("shoulder");
    const wrapped: boolean =
      region.startsWith("thigh") || region.startsWith("ribs");
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const reached: IAutoMovieMotionHumanClinch.IPlaceResult = placeOn(
        seen(t),
      );
      const contact: IAutoMovieMotionHumanClinch.IPlaceResult =
        sleeved && release <= t && t < rest
          ? {
              ...reached,
              point: AutoMovieEngineVector3.add(
                reached.point,
                AutoMovieEngineVector3.scale(
                  reached.normal,
                  separation *
                    Math.sin(Math.PI * ((t - release) / returning)) ** 2,
                ),
              ),
            }
          : reached;
      // The palm lies open on the region: curled fingers folded the thumb
      // and tips into the partner's thigh or chest. On a shoulder its
      // fingers point up. On a thigh they wrap around it, so the thumb
      // lies along the cylinder, up the thigh, instead of across it; on the
      // side of the chest likewise, the push's hazu grip with the thumb up
      // under the armpit and the fingers round the side.
      const laid: IAutoMovieHumanLimbGoal = goalOf(
        palm(
          posture,
          contact,
          shoulder
            ? { x: 0, y: 1, z: 0 }
            : wrapped
              ? AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.cross(
                      { x: 0, y: 1, z: 0 },
                      contact.normal,
                    ),
                    sign,
                  ),
                )
              : undefined,
        ),
      );
      if (take <= t && t < release) {
        const at: IAutoMovieVector3 =
          trunk(posture)[upperArmIndex]!.worldPosition;
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          laid.point,
          at,
        );
        const distance: number = AutoMovieEngineVector3.length(offset);
        if (distance > reachable)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "partner",
            value: p.partner,
            reason: `the staged ${side} wrist needs ${distance.toFixed(3)} m to reach the partner's ${region} at ${t.toFixed(3)} s, beyond its ${reachable.toFixed(3)} m reach (world offset ${offset.x.toFixed(3)}, ${offset.y.toFixed(3)}, ${offset.z.toFixed(3)} m)`,
            fix: "reposition the two actors on closer marks or select a different staged scene",
          });
      }
      return { ...laid, ...others(posture, t) };
    };
  }
  const arms: IArm[] = placed.map(
    ({ side, region }: IPlaced): IArm => ({
      side,
      goal: prepareGoal(side, region),
    }),
  );

  // The floor with the fingers shaped: the trajectory is laid on it.
  function prepareGoals(source: IAutoMovieMotionHumanActionPlan): IGoals {
    const { prepare: _prepare, preparePosture, ...prepared } = source;
    function prepareForm(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        let posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        for (const form of forms) posture = form.write(posture, t);
        return posture;
      };
    }
    const base: IAutoMovieMotionHumanActionPlan = {
      ...prepared,
      posture: prepareForm(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              prepareForm(preparePosture.call(source, channels)),
          }),
    };
    function prepareArmGoals(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        // The trajectory's seams read the plan's own arm at the reach's start and
        // the return's end (`trajectoryArmGoal`): there the floor's arm, not the
        // hand already laid on the partner.
        if (t <= reach || t >= rest) return posture;
        let limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
        for (const { side, goal } of arms)
          limbs =
            side === "left"
              ? { ...limbs, leftArm: goal(posture, t) }
              : { ...limbs, rightArm: goal(posture, t) };
        return { ...posture, limbs };
      };
    }
    const goals: IAutoMovieMotionHumanActionPlan = {
      ...base,
      posture: prepareArmGoals(base.posture),
      ...(base.preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              prepareArmGoals(base.preparePosture!(channels)),
          }),
    };
    return { base, goals };
  }
  const initial: IGoals = prepareGoals(floor);
  // The plan's goals as the scene places the partner at each second, under
  // the perception delays `seen` reads them through. This is the one
  // exception to planning on the partner as perceived when the reach starts
  // (`IAutoMovieMotionHumanArmCarry.ICarry.perceived`): a staged grapple is
  // one rehearsed scene both performers play on one clock
  // (`HumanCoupled.grappling`), so each knows the other's part before it is
  // played, as a choreography is known, and a tachiai's charge starts with
  // the reach itself, so no perception at the reach's start could foresee
  // it. A reach to a moving target is aimed at where the target will be
  // (Zago et al. 2009); here that is the scene's own partner. Nothing reads
  // a performer the scene does not hold for both, and the reaction and
  // feedback delays still apply. The plan already holds the partner's
  // motion, so no follower corrects toward it.

  // The arms leave the floor's own arms as the reach starts, the angles
  // shown before it; the entry's were not, and the reach jumped from them.
  const begun: IAutoMoviePose = prepareResolveHumanPosture(body)(
    initial.base.posture(reach),
  ).pose;
  const angles: IAutoMovieMotionHumanArmAngles.IAngles[] = arms.map(
    ({ side }: IArm): IAutoMovieMotionHumanArmAngles.IAngles =>
      prepareHumanArmAnglesAngles(side)(begun),
  );
  function lay(
    { base, goals }: IGoals,
    end: number,
  ): IAutoMovieMotionHumanActionPlan {
    // Composition prepares the constrained trajectory before returning it.
    return trajectoryArmGoal({
      context,
      plan: goals,
      base,
      side: arms[0]!.side,
      rest: angles[0]!,
      span: { start: reach, ready: take, relax: release, end },
      perceived: arms[0]!.goal,
      ...(arms.length < 2
        ? {}
        : {
            with: [
              {
                side: arms[1]!.side,
                rest: angles[1]!,
                perceived: arms[1]!.goal,
              },
            ],
          }),
    });
  }
  // The return takes the time the trajectory's own path back around the two
  // bodies needs: where the planner finds the authored return too fast, it
  // states the least seconds the action needs at its pace, and the return,
  // the one phase no partner's beat fixes, is stretched by that ratio within
  // the scene.
  function laid(readers: IGoals): IAutoMovieMotionHumanActionPlan {
    try {
      return lay(readers, rest);
    } catch (error: unknown) {
      const stretch: number | undefined = grappleArms.stretched(
        error,
        floor.end,
        release,
        rest,
      );
      if (stretch === undefined) throw error;
      return lay(readers, stretch);
    }
  }
  // The trajectory is laid when the plan is prepared; a read before lays it
  // afresh and keeps nothing.
  const { preparePosture: _demand, ...provisional } = floor;
  return {
    ...provisional,
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture =>
      arms.length === 0
        ? initial.base.posture(...args)
        : laid(initial).posture(...args),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const source: IAutoMovieMotionHumanActionPlan =
        floor.prepare?.() ?? floor;
      const readers: IGoals = prepareGoals(source);
      const {
        prepare: _prepare,
        preparePosture: _demand,
        ...prepared
      } = source;
      const traced: IAutoMovieMotionHumanActionPlan =
        arms.length === 0 ? readers.base : laid(readers);
      const shown: IAutoMovieMotionHumanActionPlan =
        traced.prepare?.() ?? traced;
      return {
        ...prepared,
        posture: shown.posture,
        ...(shown.preparePosture === undefined
          ? {}
          : { preparePosture: shown.preparePosture }),
        goals: readers.goals,
      };
    },
    goals: initial.goals,
  };
}

interface IGoals {
  base: IAutoMovieMotionHumanActionPlan;
  goals: IAutoMovieMotionHumanActionPlan;
}

/*
 * Prepare the partner as the performer has them at a second since the start: a
 * feedback delay behind on the hold, a reaction time behind elsewhere.
 * Parameter partner: The partner's reader.
 * Parameter needed: The bones read.
 * Parameter start: The action's start, seconds.
 * Parameter take: The hold's start, seconds since the start.
 * Parameter release: The hold's end, seconds since the start.
 * Returns: The reader of the partner's bones by a second since the start.
 */
function prepareSeen(
  partner: IAutoMovieMotionHumanPerformerReader,
  needed: readonly AutoMovieHumanoidBone[],
  start: number,
  take: number,
  release: number,
): (t: number) => IAutoMovieResolvedBones {
  const read = partner.prepareBones(needed);
  return (t: number): IAutoMovieResolvedBones =>
    read(
      Math.max(
        0,
        start +
          t -
          (take <= t && t < release
            ? HumanPerception.HELD
            : HumanPerception.REACTION),
      ),
    );
}

/*
 * A gripping hand and the partner's region it is laid on.
 */
interface IPlaced {
  /*
   * The hand.
   */
  side: AutoMovieHumanSide;

  /*
   * The partner's region.
   */
  region: AutoMovieHumanoidRegion;
}

/*
 * A gripping hand and its goal on the partner by the posture and a second.
 */
interface IArm {
  /*
   * The hand.
   */
  side: AutoMovieHumanSide;

  /*
   * The reader of the hand's goal.
   */
  goal: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal;
}

/*
 * Companion types and constants of grappleArms.
 */
export namespace grappleArms {
  /*
   * The return's end the planner's own answer asks for: when a trajectory refuses
   * its duration with the least seconds the action needs at its pace, the
   * return (from `release` to `rest`) stretched by that ratio, kept within the
   * action; none for any other refusal, or one the stretch cannot meet.
   * Parameter error: What the trajectory threw.
   * Parameter end: The action's length, seconds.
   * Parameter release: The release, seconds since the start.
   * Parameter rest: The authored rest, seconds since the start.
   * Returns: The stretched rest, seconds since the start, or none.
   */
  export function stretched(
    error: unknown,
    end: number,
    release: number,
    rest: number,
  ): number | undefined {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.axis !== "duration"
    )
      return undefined;
    const feasible: AutoMovieMotionHumanRefusal["feasible"] = error.feasible;
    if (
      feasible === null ||
      feasible.kind !== "range" ||
      feasible.minimum === null ||
      feasible.minimum <= end
    )
      return undefined;
    const stretch: number =
      release + ((rest - release) * feasible.minimum) / end;
    return stretch <= end ? stretch : undefined;
  }
  /*
   * How far the shoulder throw's sleeve hand stands off the sleeve at the
   * middle of its release, in hand lengths (provisional).
   */
  export const SEPARATION: number = 0.55;

  /*
   * The scene's arms.
   */
  export interface IProps {
    /*
     * The initiator's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>;

    /*
     * The floor plan, whose posture the hands are laid on.
     */
    floor: IAutoMovieMotionHumanActionPlan;

    /*
     * The partner's region each gripping hand is laid on.
     */
    regions: Readonly<
      Partial<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>
    >;

    /*
     * The grip's clock: `reach`, `take`, `release` and `rest`, seconds since
     * the start.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The hand that separates along the sleeve on the release; none when
     * absent.
     */
    sleeve?: AutoMovieHumanSide;
  }
}
