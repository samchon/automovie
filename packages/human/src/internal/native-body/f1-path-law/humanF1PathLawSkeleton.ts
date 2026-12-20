import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanF1CentresDescribe } from "../f1-centres/humanF1CentresDescribe";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_PATH_LAW_SKELETON } from "./HUMAN_F1_PATH_LAW_SKELETON";

/**
 * Where the skeletal datum line (`SKELETON`) crosses each knot's section plane, in the section chart `[u, v]`, mm from the path
 * point; null for a family without a line or a station whose plane the line does not cross.
 */
export function humanF1PathLawSkeleton(
  family: IAutoMovieHumanConicLoft.IFamily,
): ([number, number] | null)[] {
  const line: ISkeletonLine | undefined = HUMAN_F1_PATH_LAW_SKELETON[family.name];
  const bones: AutoMovieVector3Tuple[] =
    line === undefined
      ? (HUMAN_F1_PLACING_PATHS[family.name] ?? []).filter((
        name: string,
      ): boolean => humanF1CentresDescribe(name).kind === "joint").map(
          (name: string): AutoMovieVector3Tuple => humanF1PlacementPoint(name),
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
    const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(v!, u!);
    let best: [number, number] | null = null;
    for (let k: number = 1; k < bones.length; ++k) {
      const [a, b]: AutoMovieVector3Tuple[] = [bones[k - 1]!, bones[k]!];
      const along: number = AutoMovieGeometrySolidVector.dot(
        n,
        AutoMovieGeometrySolidVector.sub(b!, a!),
      );
      if (along === 0) continue;
      const share: number = AutoMovieGeometrySolidVector.dot(n, AutoMovieGeometrySolidVector.sub(o!, a!)) / along;
      if (share < 0 || share > 1) continue;
      const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        AutoMovieGeometrySolidVector.add(
          a!,
          AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.sub(b!, a!),
            share,
          ),
        ),
        o!,
      );
      const at: [number, number] = [
        AutoMovieGeometrySolidVector.dot(q, u!),
        AutoMovieGeometrySolidVector.dot(q, v!),
      ];
      if (
        best === null || Math.hypot(at[0], at[1]) < Math.hypot(best[0], best[1])
      )
        best = at;
    }
    return best;
  });
}

interface ISkeletonLine {
  points?: readonly string[];
  frames?: readonly string[];
}
