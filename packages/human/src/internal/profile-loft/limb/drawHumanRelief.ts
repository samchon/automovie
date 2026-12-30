import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_RELIEF_SECTIONS } from "./HUMAN_RELIEF_SECTIONS";
import type { HumanReliefSpan } from "./HumanReliefSpan";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { turnHumanSection } from "./turnHumanSection";

type Point = AutoMovieVector3Tuple;
type Profile = NonNullable<IHumanSkinSketch["profile"]> & Pick<IHumanLimbTube, "offset">;

/**
 * Project a closed oval in bearing and depth onto each section of a
 * fitted tube. The outer arc of a bone stands proud of the muscle.
 * A cutter is centred in air with its inner arc crossing the skin.
 * Both taper to a pole off the exposed surface at each end.
 *
 * @param span Stations on the generating profile, in bone lengths.
 * @param degrees Centre bearing and angular half width on the host.
 * @param half Physical half width used to size the blend, in mm.
 * @param relief Signed projection of the crest or depth of the hollow, in mm.
 * @param sweep Change of bearing from the first pole to the last, in degrees.
 */
export function drawHumanRelief(
  host: Profile, span: HumanReliefSpan, degrees: readonly [number, number],
  half: number, relief: number, right: boolean = false, sweep: number = 0,
): IHumanSkinSketch {
  const [from, to] = span;
  const [bearing, width] = degrees;
  // ESTIMATE. Keep two exposed heights behind the host at the poles,
  // so the join ends within the original anatomical landmarks.
  const offset = -2 * relief;
  const places: number[] = [];
  const rows: Point[][] = [];
  // Project the two ordinates together. Both share the same host
  // point, even after the carrier has turned or the digit has bent.
  const project = (place: number, row: Point[]) => {
    const { side, front } = host.frame!(place);
    return (angle: number, height: number, outer: number, inner: number): void => {
      const turn: number = right ? (540 - angle) % 360 : angle;
      const point: Point = host.at(place, turn);
      const { cos, sin } = turnHumanSection(turn);
      const x: number = cos * side[0] + sin * front[0];
      const y: number = cos * side[1] + sin * front[1];
      const z: number = cos * side[2] + sin * front[2];
      const at = (depth: number): Point => {
        // At the two crossings preserve the exact host point. Away
        // from them, carry the entire ordinate through the fitted
        // ground and instep transforms before reflecting a right part.
        const p: Point = depth === 0 ? point : host.offset
          ? host.offset(point, [depth * x, depth * y, depth * z])
          : [point[0] + depth * x, point[1] + depth * y, point[2] + depth * z];
        return right ? [-p[0], p[1], p[2]] : p;
      };
      row[outer] = at(offset + height);
      if (outer !== inner) row[inner] = at(offset - height);
    };
  };
  for (const { along, profile, place: station } of HUMAN_RELIEF_SECTIONS) {
    const place = station(span);
    const centre: number = bearing + sweep * along / 2;
    const row: Point[] = [];
    const put = project(place, row);
    for (const { across, depth, outer, inner } of profile)
      put(centre + width * across, Math.abs(relief) * depth, outer, inner);
    places.push(place);
    rows.push(row);
  }
  const poles: Point[] = [];
  project(from, poles)(bearing - sweep / 2, 0, 0, 0);
  project(to, poles)(bearing + sweep / 2, 0, 1, 1);
  return {
    places, rows, half, detail: Math.abs(relief) / 2,
    relief: { place: places[places.length >> 1]!, bearing, width },
    start: poles[0]!, end: poles[1]!,
  };
}
