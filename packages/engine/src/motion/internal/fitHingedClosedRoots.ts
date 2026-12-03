import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwivelArcs } from "../../kinematics/AutoMovieEngineSwivelArcs";
import { AutoMovieEngineSwivelJointReadings } from "../../kinematics/AutoMovieEngineSwivelJointReadings";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";

/*
 * A reader of whether the effector joint's reading is shown unchanged by the
 * joint projection.
 */
function prepareHolds({
  flexion,
  abduction,
  twist,
}: IAutoMovieJointConstraint): (
  read: IAutoMovieResolvedJointAngles,
) => boolean {
  const holdsFlexion: (angle: number) => boolean = prepareHeld(flexion);
  const holdsAbduction: (angle: number) => boolean = prepareHeld(abduction);
  const holdsTwist: (angle: number) => boolean = prepareHeld(twist);
  return (read: IAutoMovieResolvedJointAngles): boolean =>
    holdsFlexion(read.flexion) &&
    holdsAbduction(read.abduction) &&
    holdsTwist(read.twist);
}

function prepareHeld(
  range: IAutoMovieAngleRange | null,
): (angle: number) => boolean {
  if (range === null)
    return (angle: number): boolean => Math.abs(angle) <= ADMITTED;
  const low: number = range.min + AutoMovieEngineRomTolerance;
  const high: number = range.max - AutoMovieEngineRomTolerance;
  return (angle: number): boolean => angle >= low && angle <= high;
}

/*
 * A reader of the swivels at which the immobile axis reads its clinical zero, by
 * the effector joint's rotation sampled at `SAMPLES`.
 */
function prepareRoots(
  { basis, frame }: fitHingedClosedRoots.IPropsEnd,
  axis: AutoMovieEngineSwivelJointReadings.Axis,
): (sampled: readonly IAutoMovieQuaternion[]) => number[] {
  const handed: 1 | -1 =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const axes: readonly IAutoMovieVector3[] = [
    basis.flexion,
    basis.abduction,
    AutoMovieEngineVector3.scale(basis.twist, handed),
  ];
  const prepareEntry =
    (
      i: number,
      j: number,
    ): ((
      sampled: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieSwivelArcs.ISinusoid) =>
    (
      sampled: readonly IAutoMovieQuaternion[],
    ): IAutoMovieSwivelArcs.ISinusoid =>
      AutoMovieEngineSwivelArcs.fitted(
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[0]!, axes[j]!),
        ),
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[1]!, axes[j]!),
        ),
        AutoMovieEngineVector3.dot(
          axes[i]!,
          AutoMovieEngineQuaternion.rotateVector(sampled[2]!, axes[j]!),
        ),
      );
  const distal: boolean = basis.twistPlacement === "distal";
  const axisFrame: IAutoMovieAxisFrame | undefined =
    axis === "flexion"
      ? frame?.flexion
      : axis === "abduction"
        ? frame?.abduction
        : frame?.twist;
  const neutral: number =
    AutoMovieEngineSwivelJointReadings.rig({ min: 0, max: 0 }, axisFrame)[0] *
    AutoMovieEngineQuaternion.DEG2RAD;
  // The reading of each clinical axis, as `AutoMovieEngineSwivelJointReadings.prepareOf` gives it.
  if (axis === (distal ? "flexion" : "abduction")) {
    const entry: (
      sampled: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieSwivelArcs.ISinusoid = distal
      ? prepareEntry(1, 2)
      : prepareEntry(2, 0);
    const shift: number = Math.sin(neutral);
    return (sampled: readonly IAutoMovieQuaternion[]): number[] => {
      const sine: IAutoMovieSwivelArcs.ISinusoid =
        AutoMovieEngineSwivelArcs.scaled(entry(sampled), -1);
      return AutoMovieEngineSwivelArcs.roots({ ...sine, a: sine.a - shift });
    };
  }
  const y: (
    sampled: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieSwivelArcs.ISinusoid =
    axis === "twist"
      ? prepareEntry(1, 0)
      : distal
        ? prepareEntry(0, 2)
        : prepareEntry(2, 1);
  const x: (
    sampled: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieSwivelArcs.ISinusoid =
    axis === "twist"
      ? distal
        ? prepareEntry(1, 1)
        : prepareEntry(0, 0)
      : prepareEntry(2, 2);
  const turn: 1 | -1 = axis === "twist" ? handed : 1;
  const cosine: number = Math.cos(neutral * turn);
  const sine: number = -Math.sin(neutral * turn);
  return (sampled: readonly IAutoMovieQuaternion[]): number[] =>
    AutoMovieEngineSwivelArcs.roots(
      AutoMovieEngineSwivelArcs.combined(y(sampled), cosine, x(sampled), sine),
    );
}

/*
 * The request, the caller's candidate reading and the answer of a closed-root
 * fit.
 */
export namespace fitHingedClosedRoots {
  /*
   * What a closed-root answer reads, each input in the frame the general search
   * holds it in.
   */
  export interface IProps {
    /*
     * The chain's preparation, for the upper bone's world rotation and the
     * fixed frame between the upper and the hinged bone.
     */
    prepared: IAutoMoviePreparedChainPlant;

    /*
     * The effector joint: its clinical basis, rest frame, range and the inverse
     * of its rest rotation in the hinged bone's frame.
     */
    end: IPropsEnd;
  }

  /*
   * One target's request.
   */
  export interface IRequest {
    /*
     * The target's prepared swivel geometry: its hinge branches and each
     * branch's upper and lower rotation by swivel.
     */
    geometry: IAutoMovieHingedArmSwivel.IPreparedTarget;

    /*
     * The continuation seed, when the fit continues one.
     */
    near: IAutoMovieSwivelNear | undefined;

    /*
     * The requested effector rotation in the model frame, as the general
     * search's root reading takes it.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * The candidate's reading by its bone-local upper and lower rotations.
     */
    score: (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => IScore | null;

    /*
     * The exact displayed rotation error, degrees, of a candidate, given its
     * completed prefix `(upper world * upper) * fixed lower frame`.
     */
    error: (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      above: IAutoMovieQuaternion,
    ) => number;
  }

  /*
   * One candidate's reading, as the general search's score reads it.
   */
  export interface IScore {
    /*
     * The upper joint's clinical record of this candidate.
     */
    joint: IAutoMovieJointPose;

    /*
     * The completed prefix `(upper world * upper) * fixed lower frame`.
     */
    above: IAutoMovieQuaternion;

    /*
     * Range overshoot of the upper and hinged joints plus any obstruction, zero
     * when legal.
     */
    overshoot: number;

    /*
     * The score without the displayed rotation error, which the exact score
     * adds.
     */
    deviation: number;
  }

  /*
   * The chosen candidate, in the records the swivel pose and the score issued.
   */
  export interface ISolved {
    /*
     * The upper bone's local rotation, the swivel pose's own record.
     */
    upper: IAutoMovieQuaternion;

    /*
     * The hinged bone's local rotation, the swivel pose's own record.
     */
    lower: IAutoMovieQuaternion;

    /*
     * The upper joint's clinical record, as the score read it.
     */
    joint: IAutoMovieJointPose;

    /*
     * The chosen swivel, degrees.
     */
    swivel: number;

    /*
     * The chosen hinge branch.
     */
    branch: number;

    /*
     * The reach's shortfall on that branch, metres.
     */
    shortfall: number;
  }

  /** The `end` of `IProps`. */
  export interface IPropsEnd {
    basis: IAutoMovieJointAxes;
    frame: IAutoMovieRestFrame | undefined;
    constraint: IAutoMovieJointConstraint | null;
    restInverse: IAutoMovieQuaternion;
  }

  /*
   * Answer a hinged fit that asks an effector rotation from the swivels its
   * effector joint closes, in one straight pass: the leg's case, whose ankle
   * holds one clinical axis immobile.
   *
   * With the hinge angle fixed by the reach, the effector joint's rotation is a
   * function of the swivel alone, and the immobile axis reads its clinical zero
   * at the roots of one sinusoid (`immobileAxisSwivels`' own reading, entry by
   * entry, of which only the immobile axis's entries are sampled here). Each root
   * is one candidate, scored by the caller's own reading. A candidate whose
   * effector joint reads inside its box by more than the range tolerance, with
   * the immobile axis within the projector's admission width of zero, is shown by
   * the joint projection unchanged, so its displayed rotation error is the
   * rounding of one recomposition and the candidate is met without being
   * measured; any other candidate is measured by the caller's exact error.
   *
   * The answer is the general search's closed stage's: the least exact score
   * among the candidates without overshoot, accepted when it is met. It is
   * returned only where that order is certain without the unmeasured errors,
   * which lie within the range tolerance: the chosen candidate's deviation is
   * below every other's lower bound by more than that tolerance. Everything else
   * (no root, no candidate without overshoot, a choice the tolerance could turn,
   * an unmet best) returns null, and the general search answers.
   * Parameter props: The prepared chain and the effector joint.
   * Returns: A reader of the chosen candidate, or of null where the general search
   * must answer, by the target's prepared swivel geometry, the continuation seed if
   * any, the requested effector rotation in the model frame, the caller's candidate
   * reading and its exact displayed error.
   */
  export function prepareFitHingedClosedRoots(
    props: fitHingedClosedRoots.IProps,
  ): (
    request: fitHingedClosedRoots.IRequest,
  ) => fitHingedClosedRoots.ISolved | null {
    const { end, prepared }: fitHingedClosedRoots.IProps = props;
    const { basis, frame, constraint }: fitHingedClosedRoots.IPropsEnd = end;
    if (
      basis.rotationOrder !== undefined ||
      constraint === null ||
      (constraint.swingTwist !== undefined && constraint.swingTwist !== null) ||
      (constraint.swingDeg !== undefined && constraint.swingDeg !== null)
    )
      return (): null => null;
    const immobile: AutoMovieEngineSwivelJointReadings.Axis[] = [];
    if (constraint.flexion === null) immobile.push("flexion");
    if (constraint.abduction === null) immobile.push("abduction");
    if (constraint.twist === null) immobile.push("twist");
    if (immobile.length !== 1) return (): null => null;
    const rootsOf: (sampled: readonly IAutoMovieQuaternion[]) => number[] =
      prepareRoots(end, immobile[0]!);
    const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        basis,
        frame,
      );
    const holds: (read: IAutoMovieResolvedJointAngles) => boolean =
      prepareHolds(constraint);
    return ({
      geometry,
      near,
      rotation,
      score,
      error,
    }: fitHingedClosedRoots.IRequest): fitHingedClosedRoots.ISolved | null => {
      const found: IAutoMovieHingedArmSwivel.IStop[] | null =
        geometry.branches();
      if (found === null) return null;
      const local = (
        above: IAutoMovieQuaternion,
        lower: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            end.restInverse,
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(above, lower),
              ),
              rotation,
            ),
          ),
        );
      const roots = (
        posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
      ): number[] =>
        rootsOf(
          SAMPLES.map((swivel: number): IAutoMovieQuaternion => {
            const at: AutoMovieEngineHingedArmSwivel.IPoseResult = posed(swivel);
            return local(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.multiply(
                  prepared.upper.worldRotation,
                  at.upper,
                ),
                prepared.lowerRotation,
              ),
              at.lower,
            );
          }),
        );
      const probe = (
        posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
        stop: IAutoMovieHingedArmSwivel.IStop,
        branch: number,
        swivel: number,
      ): readonly ICandidate[] => {
        const at: AutoMovieEngineHingedArmSwivel.IPoseResult = posed(swivel);
        const scored: fitHingedClosedRoots.IScore | null = score(
          at.upper,
          at.lower,
        );
        if (scored === null) return [];
        const shown: boolean = holds(decompose(local(scored.above, at.lower)));
        return [
          {
            upper: at.upper,
            lower: at.lower,
            joint: scored.joint,
            above: scored.above,
            overshoot: scored.overshoot,
            deviation: scored.deviation,
            swivel,
            branch,
            stop,
            shown,
            least: shown
              ? scored.deviation
              : scored.deviation + error(at.upper, at.lower, scored.above),
          },
        ];
      };

      // The candidates, in the order the general search meets them.
      const candidates: ICandidate[] = [];
      if (near !== undefined) {
        if (near.tolerance <= 0) return null;
        const branch: number = Math.min(near.branch, found.length - 1);
        const stop: IAutoMovieHingedArmSwivel.IStop = found[branch]!;
        const posed: (
          swivel: number,
        ) => AutoMovieEngineHingedArmSwivel.IPoseResult = geometry.pose(
          stop.theta,
        );
        for (const angle of roots(posed)) {
          const turn: number = angle - near.swivel;
          const delta: number = turn - 360 * Math.round(turn / 360);
          if (Math.abs(delta) >= AutoMovieEngineHingedArmSwivel.reach(near))
            continue;
          candidates.push(
            ...probe(
              posed,
              stop,
              branch,
              delta === 0 ? near.swivel : near.swivel + delta,
            ),
          );
        }
      } else {
        const shortfall: number = found.reduce(
          (least: number, stop: IAutoMovieHingedArmSwivel.IStop): number =>
            Math.min(least, stop.shortfall),
          Infinity,
        );
        for (const [branch, stop] of found.entries()) {
          if (
            stop.shortfall !== shortfall ||
            found.findIndex(
              (other: IAutoMovieHingedArmSwivel.IStop): boolean =>
                other.theta === stop.theta,
            ) !== branch
          )
            continue;
          const posed: (
            swivel: number,
          ) => AutoMovieEngineHingedArmSwivel.IPoseResult = geometry.pose(
            stop.theta,
          );
          for (const angle of roots(posed))
            candidates.push(...probe(posed, stop, branch, angle));
        }
      }

      // The least exact score among the candidates without overshoot is a shown
      // one only where its deviation, which bounds its exact score from below and
      // within the tolerance from above, clears every other's lower bound.
      let best: ICandidate | null = null;
      for (const candidate of candidates)
        if (
          candidate.overshoot === 0 &&
          candidate.shown &&
          (best === null || candidate.deviation < best.deviation)
        )
          best = candidate;
      if (best === null) return null;
      for (const other of candidates)
        if (
          other !== best &&
          other.overshoot === 0 &&
          other.least <= best.deviation + AutoMovieEngineRomTolerance
        )
          return null;
      return {
        upper: best.upper,
        lower: best.lower,
        joint: best.joint,
        swivel: best.swivel,
        branch: best.branch,
        shortfall: best.stop.shortfall,
      };
    };
  }
}

interface ICandidate extends fitHingedClosedRoots.IScore {
  upper: IAutoMovieQuaternion;
  lower: IAutoMovieQuaternion;
  swivel: number;
  branch: number;
  stop: IAutoMovieHingedArmSwivel.IStop;
  shown: boolean;

  /*
   * A lower bound of the exact score: the exact score itself once measured.
   */
  least: number;
}

/*
 * The swivels, degrees, that fix a sinusoid of the swivel
 * (`AutoMovieEngineSwivelJointReadings.prepareOf`'s).
 */
const SAMPLES: readonly number[] = [0, 90, 180];

/*
 * The joint projection's admission width, degrees
 * (`prepareJointRotationProjection`'s `admitted`).
 */
const ADMITTED: number = 1e-9;
