import type {
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { convexHull2D } from "../../math/internal/convexHull2D";
import { physicalBalanceAssessment as Assessment } from "./physicalBalanceAssessment";
import { physicalBalanceCandidate as Candidate } from "./physicalBalanceCandidate";
import { physicalBalanceOutline } from "./physicalBalanceOutline";
import { physicalBalancePair as Pair } from "./physicalBalancePair";

export function assessPhysicalBalance(
  input: IAutoMoviePhysicalBalance.IAssessInput,
): IAutoMoviePhysicalBalance.IResult {
  const height: number = input.center.y - input.floor;
  if (
    input.gravity <= 0 ||
    input.maximumStep <= 0 ||
    input.margin < 0 ||
    (input.inset !== undefined && input.inset < 0)
  )
    throw new Error("Invalid physical balance state or limits");
  const omega: number =
    height > 0 ? Math.sqrt(input.gravity / height) : Infinity;
  const capturePoint: IAutoMovieVector3 = {
    x: input.center.x + input.velocity.x / omega + (input.spin?.x ?? 0),
    y: input.floor,
    z: input.center.z + input.velocity.z / omega + (input.spin?.z ?? 0),
  };
  const polygon: IAutoMovieVector3[] = convexHull2D(
    input.supports.flatMap(
      (support: (typeof input.supports)[number]): IAutoMovieVector3[] =>
        support.points,
    ),
  );
  // The capture point needs a step once it leaves the outline the stance
  // holds its centre of pressure inside (Koolen et al., Corollary 3).
  const inset: number = input.inset ?? 0;
  const outside: number = physicalBalanceOutline.excess(polygon, capturePoint);
  const beyond: number = physicalBalanceOutline.excess(
    Assessment.held({ inset }, polygon),
    capturePoint,
  );
  const result: IAutoMoviePhysicalBalance.IResult = {
    state: "unrecoverable",
    capturePoint,
    polygon,
    outside,
    beyond,
  };
  if (height <= 0 || polygon.length === 0) return result;
  if (beyond <= input.margin && !input.force)
    return { ...result, state: "supported" };
  const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    input.supports.reduce(
      (
        sum: IAutoMovieVector3,
        support: IAutoMoviePhysicalSupportPatch,
      ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, support.position),
      { x: 0, y: 0, z: 0 },
    ),
    1 / input.supports.length,
  );
  const direction: IAutoMovieVector3 = {
    x: capturePoint.x - centroid.x,
    y: 0,
    z: capturePoint.z - centroid.z,
  };
  const denominator: number = direction.x ** 2 + direction.z ** 2;
  // A swing over distance d lands after the unloading ramp and the
  // quickest minimum-jerk transfer the leg's acceleration bound allows.
  const timing: IAutoMoviePhysicalBalance.IAssessInput["swing"] =
    input.swing &&
    input.swing.acceleration > 0 &&
    input.swing.ramp >= 0 &&
    input.swing.height >= 0 &&
    (input.swing.landing === undefined || input.swing.landing >= 0)
      ? input.swing
      : undefined;
  // A swing under way lands its elapsed time sooner than a fresh one.
  const scope: AutoMovieEnginePhysicalBalance.IAssessment = {
    input,
    omega,
    capturePoint,
    inset,
    result,
    centroid,
    direction,
    denominator,
    timing,
    spent: Math.max(0, timing?.elapsed ?? 0),
  }; // A pair under way is planned again as that pair.
  if (input.pair) {
    const lead: IAutoMoviePhysicalSupportPatch | undefined =
      input.supports.find(
        (support: (typeof input.supports)[number]): boolean =>
          support.bone === input.pair![0],
      );
    const partner: IAutoMoviePhysicalSupportPatch | undefined =
      input.supports.find(
        (support: (typeof input.supports)[number]): boolean =>
          support.bone === input.pair![1],
      );
    return lead && partner && lead !== partner
      ? Pair.paired(scope, lead, partner, Pair.pair(scope, lead, partner))
      : result;
  }
  const candidates: Candidate.ICandidate[] = input.supports.flatMap(
    (support: (typeof input.supports)[number]): Candidate.ICandidate[] =>
      Candidate.candidate(scope, support),
  );
  candidates.sort(
    (a: (typeof candidates)[number], b: (typeof candidates)[number]): number =>
      Number(b.viable) - Number(a.viable) ||
      // Among steps none of which captures, the one that leaves the capture
      // point least past its new support at landing: viability is soft, its
      // violation minimized (Khadiv et al. 2017, Section III-B).
      (!a.viable && !b.viable ? a.violation - b.violation : 0) ||
      // Unloading ranks capturing steps only: a limb that can leave the
      // commanded centre of pressure but cannot capture is no help, as a
      // rear foot under a forward push, already unloaded but unable to
      // extend the support toward the push.
      Number(b.viable && b.unloadable) - Number(a.viable && a.unloadable) ||
      Number(a.support.bone === input.recent) -
        Number(b.support.bone === input.recent) ||
      a.distance - b.distance ||
      b.lead - a.lead ||
      a.phase - b.phase,
  );
  const best: (typeof candidates)[number] | undefined = candidates[0];
  if (
    best === undefined ||
    input.supports.length - 1 < input.pattern.minimumSupports
  )
    return result;
  // A hoisted function declaration does not see the narrowing above.
  const chosen: (typeof candidates)[number] = best;
  // A four-support body whose every capturing step still bears the
  // commanded centre of pressure steps the chosen limb with its diagonal
  // instead, when that pair captures: the limb across the supports'
  // centroid from it, so the other diagonal is left holding (Chen et al.
  // 2022, Section 2.1, Example 1; design-4017-pair). Without a commanded
  // centre of pressure no limb is known to bear it, and a biped has no
  // pair.
  if (
    timing &&
    input.pressure !== undefined &&
    input.supports.length === 4 &&
    input.supports.length - 2 >= input.pattern.minimumSupports &&
    !candidates.some(
      (candidate: (typeof candidates)[number]): boolean =>
        candidate.viable && candidate.unloadable,
    )
  ) {
    function across(other: IAutoMoviePhysicalSupportPatch): number {
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        chosen.support.position,
        centroid,
      );
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        other.position,
        centroid,
      );
      const lengths: number = Math.hypot(a.x, a.z) * Math.hypot(b.x, b.z);
      return lengths > 0 ? (a.x * b.x + a.z * b.z) / lengths : 1;
    }
    const partner: IAutoMoviePhysicalSupportPatch | undefined = input.supports
      .filter(
        (other: (typeof input.supports)[number]): boolean =>
          other !== chosen.support &&
          !input.unavailable.includes(other.bone) &&
          input.pattern.limbs.some(
            (limb: (typeof input.pattern.limbs)[number]): boolean =>
              limb.bone === other.bone,
          ),
      )
      .sort(
        (
          a: IAutoMoviePhysicalSupportPatch,
          b: IAutoMoviePhysicalSupportPatch,
        ): number => across(a) - across(b),
      )[0];
    const planned: Pair.IPair | undefined = partner
      ? Pair.pair(scope, chosen.support, partner)
      : undefined;
    if (partner && planned?.viable)
      return planned.distance < (input.inset ?? 0)
        ? { ...result, state: "supported" }
        : Pair.paired(scope, chosen.support, partner, planned);
    // With no step capturing, the pair is taken when it leaves the capture
    // point less past its new support than the best single step (Khadiv et
    // al. 2017, Section III-B).
    if (
      partner &&
      planned &&
      !chosen.viable &&
      planned.violation < chosen.violation
    )
      return Pair.paired(scope, chosen.support, partner, planned);
  }
  // A capturing step shorter than the margin is no step: the margin is the
  // centre-of-pressure law's buffer, so the body holds in double support
  // (Pratt et al., M2V2, Section VII-E1: stop in double support).
  if (timing && chosen.viable && chosen.distance < (input.inset ?? 0))
    return { ...result, state: "supported" };
  return {
    ...result,
    state: "recovery",
    step: {
      bone: chosen.support.bone,
      target: chosen.target,
      ...(timing
        ? {
            seconds: chosen.seconds,
            viable: chosen.viable,
            violation: chosen.violation,
          }
        : {}),
    },
  };
}
