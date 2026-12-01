import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StandData } from "../locomotion/StandData";
import { motionHumanBendChain } from "./motionHumanBendChain";
import { motionHumanBendSide } from "./motionHumanBendSide";
import { motionHumanBendStrain } from "./motionHumanBendStrain";
import { motionHumanBendSweep } from "./motionHumanBendSweep";

/*
 * The elbow search of `AutoMovieMotionHumanBend`: the swivel sweep of a hand
 * goal's elbow over its circle, each place read for its joints' overshoot, the
 * forearm's clearance of the body and its strain, and the best place under a
 * ranking the caller gives. The rule of an allowed place and the strain's terms
 * are stated on `AutoMovieMotionHumanBend.solve`.
 */
export namespace AutoMovieMotionHumanBendSearch {
  /*
   * Three clinical angles of a joint, degrees.
   */
  export interface IAngles {
    /*
     * Flexion.
     */
    flexion: number;

    /*
     * Abduction.
     */
    abduction: number;

    /*
     * Twist.
     */
    twist: number;
  }

  /*
   * One elbow place of a hand goal as the search reads it.
   */
  export interface ICandidate {
    /*
     * The elbow's place, world metres.
     */
    elbow: IAutoMovieVector3;

    /*
     * The shoulder's clinical angles, degrees.
     */
    angles: IAngles;

    /*
     * The forearm's world rotation the clearance was read at: the hinge's,
     * with the twist share of the hand's rotation the engine's fit gives a
     * distally twisting forearm (`motionHumanBendSweep`); solved when first
     * read where the clearance did not need it.
     */
    forearm: IAutoMovieQuaternion;

    /*
     * Degrees out of range plus the upper arm's and the forearm's depth in the
     * trunk and the legs past what the arm's trajectory admits, as degrees of turn
     * at the shoulder (`motionHumanBendSweep`); 0 when allowed. Read on
     * demand: the clearance is posed only when it is first read.
     */
    overshoot: number;

    /*
     * The joints' share of `overshoot`, a certified lower bound of it known
     * without posing the arm, which a ranking passes on (`IScore.floor`).
     */
    floor: number;

    /*
     * Whether `overshoot` is above 0, learnt from the joints or the
     * clearance's first excess without reading the whole, which a ranking
     * passes on (`IScore.positive`).
     */
    positive: () => boolean;

    /*
     * The strain, unitless; read on demand where `least` is given.
     */
    strain: number;

    /*
     * A certified lower bound of `strain` known without reading it, where the
     * hand's share of the strain is deferred
     * (`motionHumanBendStrain.least`); absent where `strain` is
     * cheap.
     */
    least?: number;
  }

  /*
   * What the engine's swivel sweep orders candidates by: `overshoot` first,
   * compared exactly, then `deviation`.
   */
  export interface IScore {
    /*
     * The first key; a getter where `floor` is given, read only where a
     * comparison needs it.
     */
    overshoot: number;

    /*
     * A certified lower bound of `overshoot` known without reading it
     * (`ICandidate.floor`); absent, `overshoot` is read at once.
     */
    floor?: number;

    /*
     * Whether `overshoot` is above 0, agreeing with it, where that is cheaper
     * to learn (`ICandidate.positive`); absent, legality is read off
     * `overshoot`.
     */
    positive?: () => boolean;

    /*
     * The second key, or its certified lower bound where `exact` is given.
     */
    deviation: number;

    /*
     * The exact second key, read only where its bound cannot decide a
     * comparison (`hingedSwivelAhead`).
     */
    exact?: () => number;
  }

  /*
   * The ranking `solve` takes: overshoot first, then the strain, deferred to
   * its certified lower bound where the candidate carries one. The overshoot
   * is passed on unread, bounded by the candidate's `floor`.
   * Parameter candidate: The candidate.
   * Returns: Its score, whose comparisons are the same as with the strain and
   * the overshoot read at once.
   */
  export function strained(candidate: ICandidate): IScore {
    return candidate.least === undefined
      ? {
          get overshoot(): number {
            return candidate.overshoot;
          },
          floor: candidate.floor,
          positive: candidate.positive,
          deviation: candidate.strain,
        }
      : {
          get overshoot(): number {
            return candidate.overshoot;
          },
          floor: candidate.floor,
          positive: candidate.positive,
          deviation: candidate.least,
          exact: (): number => candidate.strain,
        };
  }

  /*
   * The ranking that takes the elbow place on a point's side of the
   * shoulder-to-wrist line. Candidates within one degree of that side come
   * first, ordered by overshoot then strain plus the radial discrepancy, which
   * is under 0.0002 there. An elbow place has two arm poses, one per bend
   * branch, and this order takes the allowed one. Every other candidate
   * follows, nearer sides first.
   * Parameter shoulder: The shoulder, world metres.
   * Parameter wrist: The wrist, world metres.
   * Parameter bend: The point whose side is taken, world metres.
   * Returns: The ranking.
   */
  export function toward(
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    bend: IAutoMovieVector3,
  ): (candidate: ICandidate) => IScore {
    return motionHumanBendSide(shoulder, wrist, bend);
  }

  /*
   * The strain `search` ranks an elbow place by, read from the rotations of
   * another fit of the same arm (`fitChainToTarget`'s `strain`): the upper
   * arm's bone-local rotation, read in the arm's own clinical frame, and the
   * lower arm's world rotation.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter rotation: The hand's world rotation, when its turn counts as strain.
   * Returns: The strain of a candidate, or null when the rig has no arm chain.
   */
  export function strainOf(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    rotation: IAutoMovieQuaternion | undefined,
  ):
    | ((
        upper: IAutoMovieQuaternion,
        lower: IAutoMovieQuaternion,
        lowerWorld: IAutoMovieQuaternion,
      ) => number)
    | null {
    const chain: motionHumanBendChain.IChain | null = motionHumanBendChain(
      body,
      { root: { x: 0, y: 0, z: 0 }, yaw: 0 },
      side,
    );
    const neutral: IAngles | null = body.hanging[side];
    if (chain === null || neutral === null) return null;
    const upperBone: AutoMovieHumanoidBone = chain.prepared.chain.upper;
    const lowerAxes: IAutoMovieJointAxes | undefined =
      chain.axes[chain.prepared.chain.lower];
    if (lowerAxes === undefined) return null;
    const strained: (
      u: IAngles,
      lowerWorld: () => IAutoMovieQuaternion,
    ) => number = motionHumanBendStrain(
      chain,
      body,
      side,
      rotation,
      neutral,
      lowerAxes,
    );
    return (
      upper: IAutoMovieQuaternion,
      _lower: IAutoMovieQuaternion,
      lowerWorld: IAutoMovieQuaternion,
    ): number =>
      strained(
        AutoMovieEngineKinematics.decomposeJointRotation(
          upper,
          chain.axes[upperBone],
          AutoMovieEngineHumanoidRestFrame[upperBone],
          chain.prepared.upperDomain,
        ),
        (): IAutoMovieQuaternion => lowerWorld,
      );
  }
  /*
   * `AutoMovieMotionHumanBend.solve`'s search with the seed it was chosen at,
   * on one request's trunk prepared once: cold, or continued from a nearby
   * solve's seed; legality first, then the least strain.
   * Parameter props: The request; its `fallback` is not read.
   * Returns: The search of the request, given the seed of a nearby solve of the
   * same arm to continue (`IAutoMovieSwivelNear`) or none to sweep every
   * swivel: the candidate and its swivel and bend branch, or the reason there
   * is none.
   */
  export function continued(
    props: Pick<IAutoMovieMotionHumanBend.ISolve, ContinuedProps>,
  ): (near?: IAutoMovieSwivelNear) => ContinuedResult {
    const chain: motionHumanBendChain.IChain | null = motionHumanBendChain(
      props.body,
      props.posture,
      props.side,
    );
    const neutral: IAngles | null = props.body.hanging[props.side];
    return (near?: IAutoMovieSwivelNear): ContinuedResult2 => {
      if (chain === null || neutral === null) return "the rig has no arm chain";
      if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(props.point, chain.shoulder),
        ) > chain.span
      )
        return "the wrist is beyond the arm's span";
      return (
        motionHumanBendSweep(
          chain,
          props.body,
          props.side,
          props.point,
          props.rotation,
          neutral,
          strained,
          near,
          true,
        ) ?? "the arm chain is degenerate"
      );
    };
  }

  /*
   * The shoulder angles of an unloaded hanging arm: the wrist straight below
   * the shoulder of an upright trunk, as far as the relaxed elbow
   * (`StandData.ELBOW`) leaves it, the elbow on the hint's side. The body reads it
   * once per side (`IAutoMovieMotionHumanBody.hanging`).
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter hint: The `hang` preset's hint for an upright trunk at the origin.
   * Returns: The angles, or null when the rig has no arm chain.
   */
  export function hanging(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    hint: IAutoMovieVector3,
  ): IAngles | null {
    const chain: motionHumanBendChain.IChain | null = motionHumanBendChain(
      body,
      { root: { x: 0, y: 0, z: 0 }, yaw: 0 },
      side,
    );
    if (chain === null) return null;

    // The wrist under the elbow a standing posture relaxes the arm to
    // (`StandData.ELBOW`): the law of cosines on the two segments, as a share
    // of the straight arm.
    const upper: number = body.measure.upperArm;
    const fore: number = body.measure.forearm;
    const flexion: number = (StandData.ELBOW * Math.PI) / 180;
    const share: number =
      Math.sqrt(
        upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
      ) /
      (upper + fore);
    const point: IAutoMovieVector3 = {
      x: chain.shoulder.x,
      y: chain.shoulder.y - share * chain.span,
      z: chain.shoulder.z,
    };
    return (
      motionHumanBendSweep(
        chain,
        body,
        side,
        point,
        undefined,
        null,
        motionHumanBendSide.prepare(chain.shoulder, point, hint),
      )?.candidate.angles ?? null
    );
  }

  /*
   * The search `solve` and `strain` share: prepares the chain, refuses a wrist
   * out of reach and returns the best candidate under a ranking.
   * Parameter props: The request.
   * Parameter rank: The ranking of a candidate, given the prepared chain; its
   * overshoot is positive wherever the candidate's is, so the swivels the
   * upper arm's range refuses are spared.
   * Returns: The candidate, or the reason there is none.
   */
  export function search(
    props: IAutoMovieMotionHumanBend.ISolve,
    rank: (
      chain: motionHumanBendChain.IChain,
    ) => (candidate: ICandidate) => IScore,
  ): SearchResult {
    return prepare(props)(props, rank);
  }

  /*
   * Prepare one unchanged body's trunk/side for actual differently ranked
   * sweeps.
   */
  export function prepare(
    props: Pick<IAutoMovieMotionHumanBend.ISolve, PrepareProps>,
    source?: motionHumanBendChain.IPrepared,
  ): (
    goal: Pick<IAutoMovieMotionHumanBend.ISolve, PrepareGoalResult>,
    rank: Parameters<typeof search>[1],
  ) => PrepareResult {
    const chain: motionHumanBendChain.IChain | null = motionHumanBendChain(
      props.body,
      props.posture,
      props.side,
      source,
    );
    const neutral: IAngles | null = props.body.hanging[props.side];
    return (
      goal: Pick<IAutoMovieMotionHumanBend.ISolve, PrepareGoal>,
      rank: Parameters<typeof search>[1],
    ): PrepareResult2 => {
      if (chain === null || neutral === null) return "the rig has no arm chain";
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(goal.point, chain.shoulder),
      );
      if (distance > chain.span)
        return `the wrist is ${distance.toFixed(3)} m from the shoulder and the arm is ${chain.span.toFixed(3)} m long`;
      const ranking: (candidate: ICandidate) => IScore = rank(chain);
      return (
        motionHumanBendSweep(
          chain,
          props.body,
          props.side,
          goal.point,
          goal.rotation,
          neutral,
          ranking,
          undefined,
          ranking === strained,
        )?.candidate ?? "the arm chain is degenerate"
      );
    };
  }

  /*
   * The alternatives of `ContinuedResult2`'s site.
   */
  type ContinuedResult2 = IContinuedResult2 | string;

  /*
   * The record of `IContinuedResult2`'s site.
   */
  type IContinuedResult2 = {
    candidate: ICandidate;
    seed: IAutoMovieSwivelSeed;
  };
  /*
   * The alternatives of `ContinuedResult`'s site.
   */
  type ContinuedResult = IContinuedResult | string;

  /*
   * The record of `IContinuedResult`'s site.
   */
  type IContinuedResult = { candidate: ICandidate; seed: IAutoMovieSwivelSeed };
  /*
   * The alternatives of `SearchResult`'s site.
   */
  type SearchResult = ICandidate | string;

  /*
   * The alternatives of `PrepareResult2`'s site.
   */
  type PrepareResult2 = ICandidate | string;

  /*
   * The alternatives of `PrepareResult`'s site.
   */
  type PrepareResult = ICandidate | string;
}

/*
 * The alternatives of `PrepareGoal`'s site.
 */
type PrepareGoal = "point" | "rotation";

/*
 * The alternatives of `PrepareGoalResult`'s site.
 */
type PrepareGoalResult = "point" | "rotation";

/*
 * The alternatives of `PrepareProps`'s site.
 */
type PrepareProps = "body" | "posture" | "side";

/*
 * The alternatives of `ContinuedProps`'s site.
 */
type ContinuedProps = "body" | "posture" | "side" | "point" | "rotation";
