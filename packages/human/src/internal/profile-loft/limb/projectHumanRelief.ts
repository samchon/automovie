import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_RELIEF_SECTIONS } from "./HUMAN_RELIEF_SECTIONS";
import type { HumanReliefSpan } from "./HumanReliefSpan";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanRelief } from "./drawHumanRelief";

/**
 * Size the joining round on the projected section, in millimetres.
 *
 * The half chord of the transverse footprint, half the axial reach and
 * the burial at the two poles all limit the round. The broad back and
 * knee use up to a quarter of the half span for the round. Keep their
 * poles more than two radii from the crossing, even on a small build. The
 * deepest arc lies five heights inside the host. Keep it on this side of
 * the opposite wall even when the calipers differ from the usual ratios.
 */
export function projectHumanRelief(
  host: NonNullable<IHumanSkinSketch["profile"]> & Pick<IHumanLimbTube, "offset">,
  span: HumanReliefSpan,
  bearing: number,
  width: number,
  height: number,
  sweep: number = 0,
  right: boolean = false,
  breadthLimit?: number,
): IHumanSkinSketch {
  const [start, end] = span;
  const middle: number = HUMAN_RELIEF_SECTIONS[HUMAN_RELIEF_SECTIONS.length >> 1]!.place(span);
  const turn: number = right ? (540 - bearing) % 360 : bearing;
  const crest = host.at(middle, turn);
  const depth: number = AutoMovieGeometrySolidVector.distance(crest, host.at(middle, (turn + 180) % 360));
  const across: number = AutoMovieGeometrySolidVector.distance(host.at(middle, turn - width), host.at(middle, turn + width));
  const side: number = right ? -1 : 1;
  const first = host.at(start, turn - side * sweep / 2);
  const last = host.at(end, turn + side * sweep / 2);
  const reach = Math.min(AutoMovieGeometrySolidVector.distance(first, last) / 2, AutoMovieGeometrySolidVector.distance(first, crest), AutoMovieGeometrySolidVector.distance(crest, last));
  const rise: number = Math.min(Math.abs(height), depth / 10, reach / 2, across / 4);
  const half: number = Math.min(across / 2, reach,
    breadthLimit === undefined ? 4 * rise : Math.min(breadthLimit, 3 * rise));
  const drawing = drawHumanRelief(host, span, [bearing, width], half, Math.sign(height) * rise, right, sweep);
  if (!host.offset) return drawing;
  // Grounding and the instep can compress a depth ordinate. Size
  // the round and the local sampling cell from the carried poles
  // and the actual exposed crest, with the original limits intact.
  const row = drawing.rows[drawing.rows.length >> 1]!;
  const peak = row[height < 0 ? row.length / 2 : 0]!;
  const distance = (source: typeof crest, point: typeof crest): number =>
    AutoMovieGeometrySolidVector.distance(source, right ? [-point[0], point[1], point[2]] : point);
  const physical = Math.min(rise, distance(crest, peak),
    distance(first, drawing.start!) / 2, distance(last, drawing.end!) / 2);
  return physical < rise ? {
    ...drawing, half: Math.min(half, 4 * physical), detail: physical / 2,
  } : drawing;
}
