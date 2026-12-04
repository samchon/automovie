import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";

import { describe } from "./describe";
import { section } from "./section";

type IOffset = AutoMovieHumanF1Centres.IOffset;

export function offsets(family: IAutoMovieHumanConicLoft.IFamily): IOffset[] {
  const names: readonly string[] =
    BONES[family.name] ?? (AutoMovieHumanF1Placing.PATHS[family.name] ?? []).filter((name: string): boolean => describe(name).kind === "joint");
  const bones: AutoMovieVector3Tuple[] = names.map(
    (name: string): AutoMovieVector3Tuple =>
      AutoMovieHumanF1Placement.point(name),
  );
  const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(family);
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
    family,
  );

  // The distance to one bone and the point's share along it; a share outside [0, 1] on an end bone lies past the bone line.
  function toSegment(p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): [number, number] {
    const ab: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(b, a);
    const share: number = AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(p, a), ab) / AutoMovieHumanSegmentFrame.dot(ab, ab);
    const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      p,
      AutoMovieHumanSegmentFrame.add(
        a,
        AutoMovieHumanSegmentFrame.scale(ab, Math.min(1, Math.max(0, share))),
      ),
    );
    return [Math.hypot(q[0], q[1], q[2]), share];
  }
  return family.knots.map((station: number): IOffset => {
    const o: readonly number[] = axis.at(station).origin;
    const p: AutoMovieVector3Tuple = [o[0]!, o[1]!, o[2]!];
    let bone: number | null = null;
    let least: number = Infinity;
    for (let k: number = 1; k < bones.length; ++k) {
      const [distance, share]: [number, number] = toSegment(
        p,
        bones[k - 1]!,
        bones[k]!,
      );
      if (distance >= least) continue;
      least = distance;
      bone = (k === 1 && share < 0) || (k === bones.length - 1 && share > 1) ? null : distance;
    }
    return {
      station,
      centroid: section(family, read, station).centroid,
      bone,
    };
  });
}

/*
 * The bone line of a path: the joint centres its segments run between, by their names in the placing table. The arm's and the hand's
 * shared path starts at two thorax datums, so its bone line starts at the glenohumeral centre instead.
 */
const BONES: Readonly<Record<string, readonly string[]>> = {
  arm: ["upperarm", "lowerarm", "hand", "middle1"],
  hand: ["upperarm", "lowerarm", "hand", "middle1"],
};
