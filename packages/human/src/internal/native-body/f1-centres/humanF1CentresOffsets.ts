import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Centres } from "../f1/AutoMovieHumanF1Centres";
import { humanF1CentresBones } from "./humanF1CentresBones";
import { humanF1CentresSection } from "./humanF1CentresSection";

/**
 * How far a family's path stands from its sections' own centres and from its bone line, at every knot.
 */
export function humanF1CentresOffsets(
  family: IAutoMovieHumanConicLoft.IFamily,
): AutoMovieHumanF1Centres.IOffset[] {
  const names: readonly string[] = humanF1CentresBones(
    HUMAN_F1_PLACING_PATHS[family.name] ?? [],
  );
  const bones: AutoMovieVector3Tuple[] = names.map(
    (name: string): AutoMovieVector3Tuple => humanF1PlacementPoint(name),
  );
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(family);
  const read: (s: number) => number[] = humanConicLoftReader(family);

  // The distance to one bone and the point's share along it; a share outside [0, 1] on an end bone lies past the bone line.
  function toSegment(
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): [number, number] {
    const ab: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
    const share: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, a), ab) /
      AutoMovieGeometrySolidVector.dot(ab, ab);
    const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      p,
      AutoMovieGeometrySolidVector.add(
        a,
        AutoMovieGeometrySolidVector.scale(ab, Math.min(1, Math.max(0, share))),
      ),
    );
    return [Math.hypot(q[0], q[1], q[2]), share];
  }
  return family.knots.map((
    station: number,
  ): AutoMovieHumanF1Centres.IOffset => {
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
