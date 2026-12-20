import { AutoMovieGeometryHingedArmSwivel } from "../../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRomTolerance } from "../../../rom/AutoMovieGeometryRomTolerance";
import { AutoMovieGeometrySwivelJointReadings } from "../../../kinematics/inverse/AutoMovieGeometrySwivelJointReadings";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { ICandidate } from "./ICandidate";
import type { IProps as IFitHingedClosedRootsProps } from "./IProps";
import type { IPropsEnd as IFitHingedClosedRootsPropsEnd } from "./IPropsEnd";
import type { IRequest as IFitHingedClosedRootsRequest } from "./IRequest";
import type { IScore as IFitHingedClosedRootsScore } from "./IScore";
import type { ISolved as IFitHingedClosedRootsSolved } from "./ISolved";
import { SAMPLES } from "./SAMPLES";
import { prepareHolds } from "./prepareHolds";
import { prepareRoots } from "./prepareRoots";

const shortestDegrees = AutoMovieGeometryMath.shortestDegrees;

interface IClosedRootsEndCache {
  readonly basis: IFitHingedClosedRootsPropsEnd["basis"];
  readonly frame: IFitHingedClosedRootsPropsEnd["frame"];
  readonly rootsOf: (sampled: readonly IAutoMovieQuaternion[]) => number[];
  readonly decompose: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles;
  readonly holds: (read: IAutoMovieResolvedJointAngles) => boolean;
}

const CLOSED_ROOTS_END_CACHE: WeakMap<object, IClosedRootsEndCache> =
  new WeakMap();

/**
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
  props: IFitHingedClosedRootsProps,
): (
  request: IFitHingedClosedRootsRequest,
) => IFitHingedClosedRootsSolved | null {
  const { end, prepared }: IFitHingedClosedRootsProps = props;
  const { basis, frame, constraint }: IFitHingedClosedRootsPropsEnd = end;
  if (
    basis.rotationOrder !== undefined ||
    constraint === null ||
    (constraint.swingTwist !== undefined && constraint.swingTwist !== null) ||
    (constraint.swingDeg !== undefined && constraint.swingDeg !== null)
  )
    return (): null => null;
  let cached: IClosedRootsEndCache | undefined =
    CLOSED_ROOTS_END_CACHE.get(constraint);
  if (
    cached === undefined ||
    cached.basis !== basis ||
    cached.frame !== frame
  ) {
    const immobile: AutoMovieGeometrySwivelJointReadings.Axis[] = [];
    if (constraint.flexion === null) immobile.push("flexion");
    if (constraint.abduction === null) immobile.push("abduction");
    if (constraint.twist === null) immobile.push("twist");
    if (immobile.length !== 1) return (): null => null;
    cached = {
      basis,
      frame,
      rootsOf: prepareRoots(end, immobile[0]!),
      decompose:
        AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
          basis,
          frame,
        ),
      holds: prepareHolds(constraint),
    };
    CLOSED_ROOTS_END_CACHE.set(constraint, cached);
  }
  const { rootsOf, decompose, holds }: IClosedRootsEndCache = cached;
  return ({
    geometry,
    near,
    rotation,
    score,
    error,
  }: IFitHingedClosedRootsRequest): IFitHingedClosedRootsSolved | null => {
    const found: IAutoMovieHingedArmSwivel.IStop[] | null =
      geometry.branches();
    if (found === null) return null;
    const local = (
      above: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion =>
      AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          end.restInverse,
          AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(
              AutoMovieGeometryQuaternion.multiply(above, lower),
            ),
            rotation,
          ),
        ),
      );
    const roots = (
      posed: (swivel: number) => AutoMovieGeometryHingedArmSwivel.IPoseResult,
    ): number[] =>
      rootsOf(
        SAMPLES.map((swivel: number): IAutoMovieQuaternion => {
          const at: AutoMovieGeometryHingedArmSwivel.IPoseResult = posed(swivel);
          return local(
            AutoMovieGeometryQuaternion.multiply(
              AutoMovieGeometryQuaternion.multiply(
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
      posed: (swivel: number) => AutoMovieGeometryHingedArmSwivel.IPoseResult,
      stop: IAutoMovieHingedArmSwivel.IStop,
      branch: number,
      swivel: number,
    ): readonly ICandidate[] => {
      const at: AutoMovieGeometryHingedArmSwivel.IPoseResult = posed(swivel);
      const scored: IFitHingedClosedRootsScore | null = score(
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
      ) => AutoMovieGeometryHingedArmSwivel.IPoseResult = geometry.pose(stop.theta);
      for (const angle of roots(posed)) {
        const delta: number = shortestDegrees(angle - near.swivel);
        if (Math.abs(delta) >= AutoMovieGeometryHingedArmSwivel.reach(near))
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
        ) => AutoMovieGeometryHingedArmSwivel.IPoseResult = geometry.pose(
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
        other.least <= best.deviation + AutoMovieGeometryRomTolerance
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
