import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1Centres } from "../../../../generation/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Placement } from "../../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../../generation/AutoMovieHumanSegmentFrame";

import { SKELETON } from "../SKELETON";

export function skeleton(family: IAutoMovieHumanConicLoft.IFamily): ([number, number] | null)[] {
  const line: ISkeletonLine | undefined = SKELETON[family.name];
  const bones: AutoMovieVector3Tuple[] =
    line === undefined
      ? (AutoMovieHumanF1Placing.PATHS[family.name] ?? []).filter((name: string): boolean => AutoMovieHumanF1Centres.describe(name).kind === "joint").map(
          (name: string): AutoMovieVector3Tuple =>
            AutoMovieHumanF1Placement.point(name),
        )
      : [
          ...(line.points ?? []).map((name: string): AutoMovieVector3Tuple => AutoMovieHumanF1Placement.point(name)),
          ...(line.frames ?? []).map((name: string): AutoMovieVector3Tuple => AutoMovieHumanF1Placement.frame(name).origin),
        ];
  const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(family);
  return family.knots.map((station: number): [number, number] | null => {
    const frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]> = axis.at(station);
    const [o, u, v]: AutoMovieVector3Tuple[] = [
      [...frame.origin] as AutoMovieVector3Tuple,
      [...frame.u] as AutoMovieVector3Tuple,
      [...frame.v] as AutoMovieVector3Tuple,
    ];
    const n: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(v!, u!);
    let best: [number, number] | null = null;
    for (let k: number = 1; k < bones.length; ++k) {
      const [a, b]: AutoMovieVector3Tuple[] = [bones[k - 1]!, bones[k]!];
      const along: number = AutoMovieHumanSegmentFrame.dot(
        n,
        AutoMovieHumanSegmentFrame.sub(b!, a!),
      );
      if (along === 0) continue;
      const share: number = AutoMovieHumanSegmentFrame.dot(n, AutoMovieHumanSegmentFrame.sub(o!, a!)) / along;
      if (share < 0 || share > 1) continue;
      const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        AutoMovieHumanSegmentFrame.add(
          a!,
          AutoMovieHumanSegmentFrame.scale(
            AutoMovieHumanSegmentFrame.sub(b!, a!),
            share,
          ),
        ),
        o!,
      );
      const at: [number, number] = [
        AutoMovieHumanSegmentFrame.dot(q, u!),
        AutoMovieHumanSegmentFrame.dot(q, v!),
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
