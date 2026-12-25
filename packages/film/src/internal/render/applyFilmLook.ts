import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

/**
 * The picture value a look gives a colour. The colour is the encoded picture of
 * a look indexed by the picture, and light with display white at 1 of a look
 * indexed by stops.
 *
 * The lattice is read over the tetrahedron that holds the colour: from the
 * cell's first corner along the channel that lies furthest into the cell, then
 * along the second and the third. A grey colour then reads the entries of the
 * cell's grey diagonal alone.
 *
 * @reference Kasson, Nin, Plouffe & Hafner, "Performing color space conversions
 *   with three-dimensional linear interpolation", Journal of Electronic Imaging
 *   4(3), 1995: tetrahedral interpolation.
 */
export function applyFilmLook(
  look: IAutoMovieFilmLook,
  color: readonly [number, number, number],
): IColor {
  let value: IColor = [...color];
  const input: IAutoMovieFilmLook["input"] = look.input;
  if (input !== "picture")
    value = value.map(
      (light: number): number =>
        (AutoMovieGeometryMath.log(Math.max(light, DARK)) / Math.LN2 -
          input.minimum) /
        (input.maximum - input.minimum),
    ) as IColor;
  if (look.curves !== undefined) {
    const table: IAutoMovieFilmLook.ITable = look.curves;
    value = placeInTable(table, value).map(
      (place: number, channel: number): number => {
        const cell: number = Math.min(Math.floor(place), table.size - 2);
        const low: number = table.values[3 * cell + channel]!;
        const high: number = table.values[3 * cell + 3 + channel]!;
        return low + (place - cell) * (high - low);
      },
    ) as IColor;
  }
  if (look.lattice === undefined) return value;
  const { size, values }: IAutoMovieFilmLook.ITable = look.lattice;
  const place: IColor = placeInTable(look.lattice, value);
  const cell: number[] = place.map((at: number): number =>
    Math.min(Math.floor(at), size - 2),
  );
  const rest: number[] = place.map(
    (at: number, channel: number): number => at - cell[channel]!,
  );
  const order: number[] = [0, 1, 2].sort(
    (a: number, b: number): number => rest[b]! - rest[a]!,
  );
  const step: IColor = [1, size, size * size];
  let entry: number =
    cell[0]! * step[0] + cell[1]! * step[1] + cell[2]! * step[2];
  const read = (channel: number): number => values[3 * entry + channel]!;
  let held: IColor = [read(0), read(1), read(2)];
  const out: IColor = [...held];
  for (const axis of order) {
    entry += step[axis]!;
    const next: IColor = [read(0), read(1), read(2)];
    for (let channel: number = 0; channel < 3; ++channel)
      out[channel]! += rest[axis]! * (next[channel]! - held[channel]!);
    held = next;
  }
  return out;
}

type IColor = [number, number, number];

/** The light that stands for none, whose stop is below every range. */
const DARK: number = 1e-37;

/** Where a colour falls in a table, in entries from its first. */
function placeInTable(table: IAutoMovieFilmLook.ITable, color: IColor): IColor {
  const channels: readonly (keyof IAutoMovieFilmOptics.IChannels)[] = [
    "r",
    "g",
    "b",
  ];
  return color.map((value: number, index: number): number => {
    const first: number = table.minimum?.[channels[index]!] ?? 0;
    const last: number = table.maximum?.[channels[index]!] ?? 1;
    return (
      AutoMovieGeometryMath.clampUnitInterval((value - first) / (last - first)) *
      (table.size - 1)
    );
  }) as IColor;
}
