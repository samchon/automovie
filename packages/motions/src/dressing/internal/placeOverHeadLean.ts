import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { pickUpAdjust } from "../../handling/internal/pickUpAdjust";
import type { pickUpPosture } from "../../handling/internal/pickUpPosture";
import type { placeOverHeadPath } from "./placeOverHeadPath";
import type { placeOverHeadStance } from "./placeOverHeadStance";
import type { IHumanTrunkPoseWrist } from "../../compose/internal/IHumanTrunkPoseWrist";
import { humanArmPhraseStroke } from "../../compose/internal/humanArmPhraseStroke";
import { prepareHumanTrunkPoseLean } from "../../compose/internal/prepareHumanTrunkPoseLean";
import { prepareHumanTrunkPoseLeast } from "../../compose/internal/prepareHumanTrunkPoseLeast";
import { humanTrunkPoseMoving } from "../../compose/internal/humanTrunkPoseMoving";

/*
 * A neck-loop dresser's composed and leaned plan (`placeOverHead`): the base, a
 * stepped stance's step in over the reach and back over the return, both hands'
 * strokes along the loop's path in one composition, and past the crown the
 * least hinge at the hips that keeps both wrists within their arms, solved at
 * the path's key points and ridden on its progress. Read from the plan's
 * context, arms, stance, clock, origins and path.
 * Parameter scope: What the plan composes from.
 * Returns: The leaned plan and the arms' span.
 */
export function placeOverHeadLean(
  scope: placeOverHeadLean.IScope,
): placeOverHeadLean.ILean {
  const {
    context,
    body,
    side,
    other,
    stance,
    on,
    clock,
    leftOrigin,
    rightOrigin,
    path,
    holding,
    grasping,
  }: placeOverHeadLean.IScope = scope;
  // The stroke's progress and the step's envelope on the clock, read at a
  // second; the second hand lets go of the loop at `assisted` of its path.
  const stroke: (t: number) => number = clock.ratio("strokeStart", "strokeEnd");
  const envelope: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const assisted: number = path.assistUntil ?? 1;
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // A stepped stance is the base: the foot steps in over the reach and
  // back over the return, on the pick-up's minimum-jerk share
  // (`pickUpAdjust.plants`), as a touch's step is.
  const stride: pickUpPosture.IStance | null = stance.stride;
  const base: IAutoMovieMotionHumanActionPlan =
    stride === null
      ? humanBaseUnder(context, clock.end)
      : {
          end: clock.end,
          events: [],
          contacts: pickUpAdjust.preparePlants(stride)(
            clock.time("ready"),
            clock.time("relax"),
            clock.end - clock.time("relax"),
            1,
          ),
          posture: (t: number): IAutoMovieMotionHumanPosture =>
            stride.at(envelope(t)),
        };
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    primitives: [side, other].map(
      (arm: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => ({
        ...humanArmPhraseStroke({
          body,
          clock,
          side: arm,
          origin: arm === "left" ? leftOrigin : rightOrigin,
          path: (
            _posture: IAutoMovieMotionHumanPosture,
            _t: number,
            ratio: number,
          ): IAutoMovieMotionHumanArmTarget.ITarget =>
            arm === side
              ? holding(path.at(ratio))
              : grasping(path.at(Math.min(ratio, assisted))),
        }),
        // The holding hand keeps the fingers it holds the loop with.
        ...(arm === side ? { channels: [`${arm}Arm`] } : {}),
        reads: ["root", `${arm}Arm`, `${arm}Hand`],
      }),
    ),
    contact: "strokeEnd",
  });
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: clock.time("ready"),
    relax: clock.time("relax"),
    end: clock.end,
  };
  // Past the crown the loop comes down over the head to a seated
  // partner's nape and chest, below and beyond the standing arms: the
  // hands follow it there by the least hinge at the hips that brings both
  // wrists within their arms at that point of the path
  // (`humanTrunkPoseLeast`, a closed form per instant), as `dressPartner`
  // reaches a kneeling crown, so the dresser keeps its standoff at the
  // seated knees. The hinge rides the path's own progress, comes in over
  // the reach and goes out over the return on the minimum-jerk profile
  // (Flash and Hogan 1985). The crown itself is reached standing, its
  // refusal above naming the partner.
  const holdGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, side);
  const graspGoal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, other);
  function wrist(
    arm: AutoMovieHumanSide,
    goal: ReturnType<typeof prepareHumanArmTargetGoal>,
    target: IAutoMovieMotionHumanArmTarget.ITarget,
  ): IHumanTrunkPoseWrist {
    return {
      side: arm,
      point: goal(target).point,
      rotation: target.rotation,
    };
  }
  // The hinge is solved once per plan at `HINGES` + 1 evenly spaced
  // points of the path and read between them in proportion, so a
  // posture's read solves nothing.
  const hinging: ReturnType<typeof on> = on(stance.posture);
  const leastHeld: ReturnType<typeof prepareHumanTrunkPoseLeast> =
    prepareHumanTrunkPoseLeast(hinging, [side]);
  const leastBoth: ReturnType<typeof prepareHumanTrunkPoseLeast> =
    prepareHumanTrunkPoseLeast(hinging, [side, other]);
  const keyed: readonly number[] = Array.from(
    { length: HINGES + 1 },
    (_: unknown, k: number): number => {
      const ratio: number = k / HINGES;
      const at: IAutoMovieRigidTransform = path.at(ratio);
      const wrists: IHumanTrunkPoseWrist[] = [
        wrist(side, holdGoal, holding(at)),
      ];
      if (ratio <= assisted) {
        wrists.push(wrist(other, graspGoal, grasping(at)));
        return leastBoth(wrists);
      }
      return leastHeld(wrists);
    },
  );
  function hinged(ratio: number): number {
    const x: number = Math.min(HINGES, Math.max(0, ratio * HINGES));
    const k: number = Math.min(HINGES - 1, Math.floor(x));
    return keyed[k]! + (keyed[k + 1]! - keyed[k]!) * (x - k);
  }
  const rise: number = span.end - span.relax;
  function hinge(t: number): number {
    return t < span.ready
      ? hinged(0) * share(span.ready > 0 ? Math.max(0, t / span.ready) : 1)
      : t < span.relax
        ? hinged(stroke(t))
        : hinged(1) * (1 - share(Math.min(1, (t - span.relax) / rise)));
  }
  const lean: ReturnType<typeof prepareHumanTrunkPoseLean> =
    prepareHumanTrunkPoseLean(body);
  const deepest: number = Math.max(...keyed);
  function prepareLean(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture =>
      lean(read(t, projection, evaluation), hinge(t));
  }
  function wrap(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...moving } = humanTrunkPoseMoving(
      source,
      deepest,
    );
    return {
      ...moving,
      posture: prepareLean(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              prepareLean(preparePosture.call(source, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : { prepare: () => wrap(prepare.call(source)) }),
    };
  }
  const leaned: IAutoMovieMotionHumanActionPlan =
    deepest > 0 ? wrap(plan) : plan;

  return { leaned, span };
}

/*
 * What a neck-loop dresser's composed plan reads and what it is.
 */
export namespace placeOverHeadLean {
  /*
   * What a neck-loop plan composes from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlaceOverHead>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The hand that holds the loop at entry.
     */
    side: AutoMovieHumanSide;

    /*
     * The hand that takes the loop's other handle.
     */
    other: AutoMovieHumanSide;

    /*
     * The dresser's chosen stance (`placeOverHeadStance`).
     */
    stance: placeOverHeadStance.IStance;

    /*
     * The context as a stance (`placeOverHeadStance`).
     */
    on: placeOverHeadStance.IChosen["on"];

    /*
     * The phrase's clock.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The left hand's place before and after.
     */
    leftOrigin: IAutoMovieMotionHumanArmTarget.IOrigin;

    /*
     * The right hand's place before and after.
     */
    rightOrigin: IAutoMovieMotionHumanArmTarget.IOrigin;

    /*
     * The loop's path.
     */
    path: placeOverHeadPath.IPath;

    /*
     * The holding hand's target (`placeOverHeadStance.IScope.holding`).
     */
    holding: placeOverHeadStance.IScope["holding"];

    /*
     * The other hand's target (`placeOverHeadStance.IScope.grasping`).
     */
    grasping: placeOverHeadStance.IScope["grasping"];
  }

  /*
   * The leaned plan and the arms' span.
   */
  export interface ILean {
    /*
     * The composed plan, leaned at the hips past the crown.
     */
    leaned: IAutoMovieMotionHumanActionPlan;

    /*
     * The arms' trajectory span.
     */
    span: IAutoMovieMotionHumanArmPlanned.ISpan;
  }
}
/*
 * How many even pieces of the loop's path the hip hinge is solved at the ends
 * of, once per plan (provisional: the path's few key frames, each piece a
 * fraction of the descent over the head).
 */
const HINGES: number = 8;
