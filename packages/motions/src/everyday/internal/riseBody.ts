import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { stand } from "../../actions/internal/stand";
import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanArmChain } from "../../compose/internal/AutoMovieMotionHumanArmChain";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { courseHumanLegs } from "../../compose/internal/courseHumanLegs";
import { HumanLimbVanishedRefusal } from "../../posture/internal/HumanLimbVanishedRefusal";
import { humanHangingGoals } from "../../posture/internal/humanHangingGoals";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { HumanTrunk } from "./HumanTrunk";
import type { prepareRiseFeet } from "./prepareRiseFeet";
import { prepareRisePalmRoll } from "./prepareRisePalmRoll";
import type { prepareSeatedRoot } from "./prepareSeatedRoot";
import { riseRested } from "./riseRested";
import { seated } from "./seated";

/*
 * A rise's body at a second (`rise.plan`): the edging forward and the feet
 * drawn back while seated, then the seat socket's path forward and up over the
 * drawn feet with the trunk flexing and returning upright, the legs planned
 * once over the rise, the hands resting on the thighs or the armrests and
 * leaving them, the palms rolled as they bear and the bearing arm chain
 * continued until they are released. Read from the plan's context, body, seat
 * course, feet and timing.
 * Parameter scope: What the plan's body is read from.
 * Returns: The risen posture at a second.
 */
export function riseBody(
  scope: riseBody.IScope,
): (seconds: number) => IAutoMovieMotionHumanPosture {
  const {
    context,
    body,
    yaw,
    pitch0,
    relaxed,
    legged,
    legsAt,
    rests,
    entryRoot,
    edged,
    edging,
    begin,
    goal,
    drawn,
    prepared,
    away,
    rising,
    flex,
    pitchAt,
    peak,
    duration,
    seatOff,
    releasing,
    released,
    STOOD,
    LAG,
  }: riseBody.IScope = scope;
  // The rising body with its legs' goals at a second, before the hands.
  function bodyAt(t: number): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...relaxed };
    if (t < prepared) {
      const socket: IAutoMovieVector3 =
        edged !== undefined
          ? edged(AutoMovieEngineMotionSampling.minimumJerkShare(t / edging))
          : begin;
      const root: IAutoMovieVector3 = entryRoot(socket);
      return {
        root,
        yaw,
        pitch: pitch0,
        roll: 0,
        joints,
        limbs: legsAt(root, t),
      };
    }
    const u: number = t - prepared;
    const forward: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (u - away) / (STOOD * rising - away),
    );
    const up: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (u - away - LAG * rising) / ((STOOD - LAG) * rising - away),
    );
    const socket: IAutoMovieVector3 = {
      x: begin.x + (goal.x - begin.x) * forward,
      y: begin.y + (goal.y - begin.y) * up,
      z: begin.z + (goal.z - begin.z) * forward,
    };
    const pitch: number =
      u < flex
        ? pitchAt(u, peak)
        : peak *
          (1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (u - flex) / (rising - flex),
            ));
    const tilt: ReturnType<typeof HumanTrunk.incline> = HumanTrunk.incline(
      joints,
      pitch,
      HumanTrunk.pelvisLimit(
        body,
        seated.root(body, socket, { yaw, pitch: 0, roll: 0 }),
        yaw,
        drawn,
      ),
    );
    const root: IAutoMovieVector3 = seated.root(body, socket, {
      yaw,
      pitch: tilt.pitch,
      roll: 0,
    });
    return {
      root,
      yaw,
      pitch: tilt.pitch,
      roll: 0,
      joints: tilt.joints,
      limbs: legged(root, drawn),
    };
  }
  // The legs planned once over the rise from the legs it is entered with,
  // on the lowered body the hands rest on (`courseHumanLegs`): every reader
  // places the thighs the hands lie on alike.
  const legs: courseHumanLegs.Seeded = courseHumanLegs({
    body,
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      lowerHumanPosture(body, bodyAt(t)),
    span: { start: 0, end: duration },
    instants: [prepared, seatOff],
    entry: context.entry.pose,
  });
  // The palms bear where the arm the planner holds there stays clear over
  // the whole lean: the largest slide along each thigh any instant of the
  // lean asks (`seated.slides`), judged against the arm the rise's course
  // leaves from, read every `SWEEP` seconds from the preparation's end to
  // seat-off, and never short of where the palm entered (`seated.entered`).
  // The palm moves there from where it entered while the feet draw back, as
  // a person shifts the hands forward on the thighs before pushing up, then
  // bears there without sliding as the trunk leans over it. Found once here,
  // where the rise needs it.
  const resting: readonly AutoMovieHumanSide[] = (
    ["left", "right"] as const
  ).filter((side: AutoMovieHumanSide): boolean => rests?.[side] === undefined);
  const references: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmClearance.IArm>
  > = {};
  const entered: ReturnType<typeof seated.slides> = {};
  for (const side of resting) {
    references[side] = AutoMovieMotionHumanArm.angles(context.entry.pose, side);
    entered[side] = Math.max(0, seated.entered(body, context.entry.pose, side));
  }
  const swept: ReturnType<typeof seated.slides> = { ...entered };
  if (prepared > 0)
    for (let t: number = prepared; t <= seatOff + SWEEP / 2; t += SWEEP) {
      const at: number = Math.min(t, seatOff);
      const found: ReturnType<typeof seated.slides> = seated.slides(
        body,
        lowerHumanPosture(body, legs(bodyAt(at), at)),
        resting,
        references,
      );
      for (const side of resting)
        swept[side] = Math.max(swept[side] ?? 0, found[side] ?? 0);
    }
  function kept(t: number): ReturnType<typeof seated.slides> {
    if (t >= prepared) return swept;
    const share: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      t / prepared,
    );
    const moved: ReturnType<typeof seated.slides> = {};
    for (const side of resting)
      moved[side] =
        (entered[side] ?? 0) +
        ((swept[side] ?? 0) - (entered[side] ?? 0)) * share;
    return moved;
  }
  function risingPosture(seconds: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.min(duration, Math.max(0, seconds));
    return riseRested(
      body,
      legs(bodyAt(t), t),
      rests,
      yaw,
      t < prepared
        ? 1
        : 1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - prepared - away) / releasing,
            ),
      undefined,
      undefined,
      kept(t),
    );
  }
  const palmRoll: ReturnType<typeof prepareRisePalmRoll> = prepareRisePalmRoll(
    body,
    risingPosture(seatOff),
    (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => rests?.[side] === undefined,
    ),
  );
  function supported(t: number): IAutoMovieMotionHumanPosture {
    return palmRoll(
      risingPosture(t),
      AutoMovieEngineMotionSampling.minimumJerkShare((t - prepared) / away) *
        (1 -
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - seatOff) / releasing,
          )),
    );
  }
  // The hands bear on the thighs or the armrests and leave them on the
  // fitted course (`AutoMovieMotionHumanArmChain.continued`), each instant
  // continuing the swivel the one before chose. Where that course would
  // have to jump to another elbow path, the span is planned, as the refusal
  // asks: the bearing held to seat-off and the release the planner's
  // joint-space transport to the hanging arms (`courseArmGoal`), as a put
  // down's return is. A slerped release turned m1's forearm, already near
  // its twist's end on its thigh, past it as m1 left an office chair.
  function laid(): (seconds: number) => IAutoMovieMotionHumanPosture {
    try {
      return AutoMovieMotionHumanArmChain.continued(body, released, supported);
    } catch (error: unknown) {
      if (!(error instanceof HumanLimbVanishedRefusal)) throw error;
    }
    const goals: IAutoMovieMotionHumanActionPlan = {
      duration: released,
      events: [],
      contacts: [],
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(released, Math.max(0, seconds));
        return t < released
          ? supported(t)
          : humanHangingGoals(body, risingPosture(released));
      },
    };
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: 0,
      ready: 0,
      relax: seatOff,
      end: released,
    };
    const coursed: IAutoMovieMotionHumanActionPlan = courseArmGoal({
      context,
      plan: goals,
      side: "left",
      span,
      beside: AutoMovieMotionHumanArm.together(),
      with: [{ side: "right", span }],
    });
    coursed.prepare?.();
    return (seconds: number): IAutoMovieMotionHumanPosture =>
      coursed.posture(seconds);
  }
  const bearing: (seconds: number) => IAutoMovieMotionHumanPosture = laid();
  function rose(seconds: number): IAutoMovieMotionHumanPosture {
    return seconds < released ? bearing(seconds) : risingPosture(seconds);
  }

  return rose;
}

/*
 * What a rise's body reads.
 */
export namespace riseBody {
  /*
   * What a rise plan reads its body from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The seated heading, degrees.
     */
    yaw: number;

    /*
     * The entry's trunk pitch, degrees.
     */
    pitch0: number;

    /*
     * The relaxed upright joints.
     */
    relaxed: IAutoMovieMotionHumanPosture["joints"];

    /*
     * The legs' goals on a root over set feet (`stand.prepareLegs`).
     */
    legged: ReturnType<typeof stand.prepareLegs>;

    /*
     * The legs while the feet are drawn back (`prepareRiseFeet`).
     */
    legsAt: ReturnType<typeof prepareRiseFeet>;

    /*
     * The seat's armrests the hands push on, if any.
     */
    rests: IAutoMovieMotionHumanBase.ISeat["armrests"];

    /*
     * The seated root from a socket (`prepareSeatedRoot`).
     */
    entryRoot: ReturnType<typeof prepareSeatedRoot>;

    /*
     * The socket's edging forward on the seat, if it edges.
     */
    edged: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> | undefined;

    /*
     * The edging's seconds.
     */
    edging: number;

    /*
     * The socket where the rise begins.
     */
    begin: IAutoMovieVector3;

    /*
     * The socket where the rise stands.
     */
    goal: IAutoMovieVector3;

    /*
     * The drawn feet.
     */
    drawn: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * The seconds before the rise, edging and drawing the feet.
     */
    prepared: number;

    /*
     * The rise's seconds to seat-off.
     */
    away: number;

    /*
     * The rise's seconds.
     */
    rising: number;

    /*
     * The trunk's flexion seconds.
     */
    flex: number;

    /*
     * The trunk's pitch while it flexes.
     * Parameter t: Seconds of the rise.
     * Parameter peak: The peak flexion, degrees.
     * Returns: The pitch, degrees.
     */
    pitchAt: (t: number, peak: number) => number;

    /*
     * The peak trunk flexion, degrees.
     */
    peak: number;

    /*
     * The plan's seconds.
     */
    duration: number;

    /*
     * Seat-off, seconds.
     */
    seatOff: number;

    /*
     * The hands' release's seconds.
     */
    releasing: number;

    /*
     * When the hands are released, seconds.
     */
    released: number;

    /*
     * The share of the rise at which the socket stands (`rise.STOOD`).
     */
    STOOD: number;

    /*
     * The socket's rise's delay behind its forward travel (`rise.LAG`).
     */
    LAG: number;
  }
}

/*
 * The interval the rise reads its lean's clearing slides on, seconds: one film
 * frame at 30 frames a second.
 */
const SWEEP: number = 1 / 30;
