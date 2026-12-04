import { AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieViewChain } from "@automovie/interface";

export function centroid(section: IAutoMovieViewChain.ISection): [number, number] {
  if (section.fault !== null) throw new Error("trunk centre: the section is not admitted: " + section.fault);
  let [area, u, v]: [number, number, number] = [0, 0, 0];
  for (let j: number = 0; j < ROUND; ++j) {
    const t: number = (2 * Math.PI * j) / ROUND;
    const r: number = AutoMovieEngineViewChain.radius(section, t);
    area += r * r;
    u += r * r * r * Math.cos(t);
    v += r * r * r * Math.sin(t);
  }
  return [(2 * u) / (3 * area), (2 * v) / (3 * area)];
}

/*
 * Phases a section's area is integrated over.
 */
const ROUND: number = 1440;
