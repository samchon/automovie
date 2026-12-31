import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { betweenHumanPoints } from "./betweenHumanPoints";

/** A single longitudinal generator, including both poles when present. */
export function humanSkinGenerator(part: IHumanSkinSketch, column: number): (station: number) => AutoMovieVector3Tuple {
  const { rows } = part;
  const n = rows[0]!.length;
  const base = Math.floor(column);
  const i = (base % n + n) % n;
  const fraction = column - base;
  const at = (r: number): AutoMovieVector3Tuple => {
    if (r < 0) return part.start!;
    if (r >= rows.length) return part.end!;
    const row = rows[r]!;
    return fraction === 0 ? row[i]! : betweenHumanPoints(row[i]!, row[(i + 1) % n]!, fraction);
  };
  return (station) => {
    const r = Math.floor(station);
    return r === station ? at(r) : betweenHumanPoints(at(r), at(r + 1), station - r);
  };
}
