import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieViewAxis } from "@automovie/interface";
import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanF1CentresDescribe } from "./humanF1CentresDescribe";
import { humanF1CentresSection } from "./humanF1CentresSection";


type IOffset = AutoMovieHumanF1Centres.IOffset;

/**
 * How far a family's path stands from its sections' own centres and from its bone line, at every knot.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The section's centre is the mean of its four guide extremes in the chart about the path point (zero when the path is the section's centre line); the bone distance is the path point's distance to the polyline through the joint centres.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One section read and one point-to-polyline distance per knot.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Reads the stored fields only, no loft; a family with fewer than two joint centres reports no bone distance.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the knots times the bone line's segments.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure measurement coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain records.
 */
export function humanF1CentresOffsets(family: IAutoMovieHumanConicLoft.IFamily): IOffset[] {
  const names: readonly string[] =
    BONES[family.name] ?? (HUMAN_F1_PLACING_PATHS[family.name] ?? []).filter((name: string): boolean => humanF1CentresDescribe(name).kind === "joint");
  const bones: AutoMovieVector3Tuple[] = names.map(
    (name: string): AutoMovieVector3Tuple =>
      humanF1PlacementPoint(name),
  );
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
  const read: (s: number) => number[] = humanConicLoftReader(
    family,
  );

  // The distance to one bone and the point's share along it; a share outside [0, 1] on an end bone lies past the bone line.
  function toSegment(p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): [number, number] {
    const ab: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(b, a);
    const share: number = AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, a), ab) / AutoMovieEngineSolidVector.dot(ab, ab);
    const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      p,
      AutoMovieEngineSolidVector.add(
        a,
        AutoMovieEngineSolidVector.scale(ab, Math.min(1, Math.max(0, share))),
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
      centroid: humanF1CentresSection(family, read, station).centroid,
      bone,
    };
  });
}

/**
 * The bone line of a path: the joint centres its segments run between, by their names in the placing table. The arm's and the hand's
 * shared path starts at two thorax datums, so its bone line starts at the glenohumeral centre instead.
 */
const BONES: Readonly<Record<string, readonly string[]>> = {
  arm: ["upperarm", "lowerarm", "hand", "middle1"],
  hand: ["upperarm", "lowerarm", "hand", "middle1"],
};
