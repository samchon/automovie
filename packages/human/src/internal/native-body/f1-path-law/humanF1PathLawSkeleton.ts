import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieViewAxis } from "@automovie/interface";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PATH_LAW_SKELETON } from "./HUMAN_F1_PATH_LAW_SKELETON";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanF1CentresDescribe } from "../f1-centres/humanF1CentresDescribe";


/**
 * Where the skeletal datum line (`SKELETON`) crosses each knot's section plane, in the section chart `[u, v]`, mm from the path
 * point; null for a family without a line or a station whose plane the line does not cross.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The plane through the path point with normal `v x u` meets a bone `a + l (b - a)` at `l = n . (o - a) / n . (b - a)`; the point's chart coordinates are its offsets along `u` and `v`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One plane-line meeting per bone and knot; the nearest admitted meeting is kept.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A bone is not extended past its ends, so a station past the line reports none.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in knots times bones.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure measurement coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain pairs.
 */
export function humanF1PathLawSkeleton(family: IAutoMovieHumanConicLoft.IFamily): ([number, number] | null)[] {
  const line: ISkeletonLine | undefined = HUMAN_F1_PATH_LAW_SKELETON[family.name];
  const bones: AutoMovieVector3Tuple[] =
    line === undefined
      ? (HUMAN_F1_PLACING_PATHS[family.name] ?? []).filter((name: string): boolean => humanF1CentresDescribe(name).kind === "joint").map(
          (name: string): AutoMovieVector3Tuple =>
            humanF1PlacementPoint(name),
        )
      : [
          ...(line.points ?? []).map((name: string): AutoMovieVector3Tuple => humanF1PlacementPoint(name)),
          ...(line.frames ?? []).map((name: string): AutoMovieVector3Tuple => humanF1PlacementFrame(name).origin),
        ];
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
  return family.knots.map((station: number): [number, number] | null => {
    const frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]> = axis.at(station);
    const [o, u, v]: AutoMovieVector3Tuple[] = [
      [...frame.origin] as AutoMovieVector3Tuple,
      [...frame.u] as AutoMovieVector3Tuple,
      [...frame.v] as AutoMovieVector3Tuple,
    ];
    const n: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(v!, u!);
    let best: [number, number] | null = null;
    for (let k: number = 1; k < bones.length; ++k) {
      const [a, b]: AutoMovieVector3Tuple[] = [bones[k - 1]!, bones[k]!];
      const along: number = AutoMovieEngineSolidVector.dot(
        n,
        AutoMovieEngineSolidVector.sub(b!, a!),
      );
      if (along === 0) continue;
      const share: number = AutoMovieEngineSolidVector.dot(n, AutoMovieEngineSolidVector.sub(o!, a!)) / along;
      if (share < 0 || share > 1) continue;
      const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        AutoMovieEngineSolidVector.add(
          a!,
          AutoMovieEngineSolidVector.scale(
            AutoMovieEngineSolidVector.sub(b!, a!),
            share,
          ),
        ),
        o!,
      );
      const at: [number, number] = [
        AutoMovieEngineSolidVector.dot(q, u!),
        AutoMovieEngineSolidVector.dot(q, v!),
      ];
      if (best === null || Math.hypot(at[0], at[1]) < Math.hypot(best[0], best[1])) best = at;
    }
    return best;
  });
}

interface ISkeletonLine {
  points?: readonly string[];
  frames?: readonly string[];
}
