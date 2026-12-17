import { HUMAN_BROW_STRIP } from "./HUMAN_BROW_STRIP";
import type { IHumanBrowRidge } from "./IHumanBrowRidge";
import { interpolateHumanBrowGuide } from "./interpolateHumanBrowGuide";

/**
 * Lay the strips of one brow over the front view of its ridge.
 *
 * Ported from `brow_layout` in CharBaby's blender/brow_attachment.py at
 * 047e164d (MIT, Copyright (c) 2026 charbaby contributors). The source reads
 * five stations of the middle line and the brow's height from a fitted face's
 * landmarks and refuses landmarks no face has. Here the stations divide the
 * measured ridge evenly, so those refusals have nothing to check, and the
 * height follows the widths `IAutoMovieHumanBrowAppearance` documents.
 *
 * @param ridge Measured ridge of one side.
 * @param thickness Authored factor on the brow's height.
 * @returns Sideways distance from the midline and height of each vertex,
 *   metres, by strip, then row, then column.
 */
export function layoutHumanBrowStrips(
  ridge: IHumanBrowRidge,
  thickness: number,
): Float64Array {
  const { medial, tail, height }: IHumanBrowRidge = ridge;
  const { layers, rows, columns }: typeof HUMAN_BROW_STRIP = HUMAN_BROW_STRIP;
  const guide: ReturnType<typeof interpolateHumanBrowGuide> =
    interpolateHumanBrowGuide(
      Array.from({ length: STATIONS }, (_: unknown, i: number): [number, number, number] => {
        const along: number = i / (STATIONS - 1);
        const lateral: number = (1 - along) * medial.lateral + along * tail.lateral;
        return [
          lateral,
          height.at(lateral),
          (0.009 * (1 - along) + 0.002 * along) * thickness,
        ];
      }),
    );
  const layout: Float64Array = new Float64Array(2 * layers * rows * columns);
  let at: number = 0;
  for (let layer: number = 0; layer < layers; ++layer) {
    const level: number = layer / (layers - 1);
    // Turn each strip's ripple by the golden angle, so no two line up.
    const phase: number = layer * Math.PI * (3 - Math.sqrt(5));
    for (let row: number = 0; row < rows; ++row) {
      const v: number = row / (rows - 1);
      for (let column: number = 0; column < columns; ++column) {
        const u: number = column / (columns - 1);
        const s: number = Math.min(1, Math.max(
          0,
          u + 0.013 * Math.sin(phase + 3 * u) + 0.014 * (v - 0.5),
        ));
        const [lateral, middle, width]: ReturnType<typeof guide> = guide(s);
        const taper: number = Math.min(1, Math.max(0.3, 1.05 - 0.72 * s * s * s * s));
        layout[at++] = lateral;
        layout[at++] = middle + (-0.53 + 0.67 * level + 0.53 * v) * width * taper;
      }
    }
  }
  return layout;
}

/** Stations of the source's middle line. */
const STATIONS: number = 5;
