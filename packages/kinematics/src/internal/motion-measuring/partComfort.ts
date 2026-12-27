import type { IAutoMovieRigComfort } from "@automovie/interface";

import type { IComfortPart } from "./IComfortPart";

/**
 * Write the comfort of a coordinate as squares, in rising order of its value.
 *
 * A comfort is stated for radians and metres. `unit` radians or metres are one unit of the
 * coordinate, so the numbers here are for its own unit. Rows state the slope of the cost,
 * and the cost is 0 where the slope is, so it is added up from there to both sides.
 */
export function partComfort(
  comfort: IAutoMovieRigComfort,
  rest: number,
  unit: number,
): readonly IComfortPart[] {
  if (comfort.type === "square") {
    const { below, above } = comfort;
    const part = { origin: rest, value: 0, slope: 0 };
    return [
      { ...part, least: -Infinity, most: rest, bend: below * (unit * unit) },
      { ...part, least: rest, most: Infinity, bend: above * (unit * unit) },
    ];
  }
  const { rows } = comfort;
  const parts: IComfortPart[] = [];
  let value: number = 0;
  for (const [index, { at, slope }] of rows.slice(0, -1).entries()) {
    const next = rows[index + 1]!;
    const bend: number = (unit * (next.slope - slope)) / (next.at - at) / 2;
    parts.push({
      least: index === 0 ? -Infinity : at,
      most: index === rows.length - 2 ? Infinity : next.at,
      origin: at,
      value,
      slope: unit * slope,
      bend,
    });
    value += (unit * (slope + next.slope) * (next.at - at)) / 2;
  }
  // The least cost lies where the slope is 0, and it is the zero of the scale.
  const least: number = Math.min(...parts.map((
    { least: from, most: to, origin, value: begin, slope, bend },
  ) => {
    const x: number = bend > 0 ? Math.min(to - origin, Math.max(from - origin, -slope / (2 * bend))) : 0;
    return begin + (slope + bend * x) * x;
  }));
  return parts.map((part) => ({ ...part, value: part.value - least }));
}
