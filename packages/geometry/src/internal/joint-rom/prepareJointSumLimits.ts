import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieJointSumLimit,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IJointSumFault } from "./IJointSumFault";

type RestFrames = Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

/**
 * Prepare the limits that joints of a skeleton share. One that states none has
 * none.
 *
 * `scan` reports each limit a pose passes. `clamp` brings such a pose back: of
 * the terms that push the sum past its bound, each gives up the same share. A
 * term so moves toward zero, never past it, and stays in any range that holds
 * zero.
 *
 * @param restFrames Clinical angles at rest, which an unposed joint counts with.
 *   A joint without one rests at zero.
 */
export function prepareJointSumLimits(
  skeleton: Pick<IAutoMovieSkeleton, "bones" | "sumLimits">,
  restFrames: RestFrames = {},
): {
  scan: (
    joints: readonly IAutoMovieJointPose[],
    report: (fault: IJointSumFault) => void,
  ) => void;
  clamp: (joints: IAutoMovieJointPose[]) => IAutoMovieJointPose[];
} {
  type Term = IAutoMovieJointSumLimit.ITerm;
  const present: Set<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map(({ bone }): AutoMovieHumanoidBone => bone),
  );
  const own = (terms: readonly Term[]): Term[] =>
    terms.filter(({ bone }: Term): boolean => present.has(bone));
  const limits = (skeleton.sumLimits ?? []).map(
    ({ of, by, bounds }: IAutoMovieJointSumLimit) => ({
      of: own(of),
      by: own(by ?? []),
      bounds,
    }),
  );

  /** Clinical angle of a term, its rest angle where the pose leaves it. */
  function angleOf(
    { bone, axis }: Term,
    joints: readonly IAutoMovieJointPose[],
  ): number {
    return (
      joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === bone)?.[
        axis
      ] ??
      restFrames[bone]?.[axis]?.neutral ??
      0
    );
  }

  function sum(
    terms: readonly Term[],
    joints: readonly IAutoMovieJointPose[],
  ): number {
    let total: number = 0;
    for (const term of terms) total += term.weight * angleOf(term, joints);
    return total;
  }

  function scan(
    joints: readonly IAutoMovieJointPose[],
    report: (fault: IJointSumFault) => void,
  ): void {
    for (let limit: number = 0; limit < limits.length; ++limit) {
      const { of, by, bounds } = limits[limit]!;
      if (of.length === 0) continue;
      const actual: number = sum(of, joints);
      const { min, max } = boundsAt(bounds, sum(by, joints));
      if (actual > max)
        report({ limit, actual, bound: max, excess: actual - max });
      else if (actual < min)
        report({ limit, actual, bound: min, excess: min - actual });
    }
  }

  function clamp(joints: IAutoMovieJointPose[]): IAutoMovieJointPose[] {
    let output: IAutoMovieJointPose[] = joints;
    scan(joints, ({ limit, actual, bound, excess }: IJointSumFault): void => {
      const side: number = Math.sign(actual - bound);
      const pushing: Term[] = limits[limit]!.of.filter(
        (term: Term): boolean => side * term.weight * angleOf(term, output) > 0,
      );
      const push: number = side * sum(pushing, output);
      const kept: number = Math.max(0, 1 - excess / push);
      output = output.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
          pushing.reduce(
            (own: IAutoMovieJointPose, term: Term): IAutoMovieJointPose =>
              term.bone === joint.bone && own[term.axis] !== null
                ? { ...own, [term.axis]: kept * own[term.axis]! }
                : own,
            joint,
          ),
      );
    });
    return output;
  }

  return { scan, clamp };
}

function boundsAt(
  bounds: readonly IAutoMovieJointSumLimit.IBound[],
  at: number,
): { min: number; max: number } {
  const next: number = bounds.findIndex(
    (bound: IAutoMovieJointSumLimit.IBound): boolean => bound.at >= at,
  );
  if (next < 0) return bounds.at(-1)!;
  if (next === 0) return bounds[0]!;
  const [a, b] = [bounds[next - 1]!, bounds[next]!];
  const u: number = (at - a.at) / (b.at - a.at);
  return {
    min: a.min + u * (b.min - a.min),
    max: a.max + u * (b.max - a.max),
  };
}
