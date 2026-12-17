import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../architecture/building/AutoMovieArchetypeEscalator";

/** The tread centre at a station along the band, in the escalator's frame. */
export function stationEscalatorArchetype(
  band: AutoMovieArchetypeEscalator.IProfile,
  s: number,
): IAutoMovieVector3 {
  const { flat, lower, upper, straight, angle }: AutoMovieArchetypeEscalator.IProfile = band;
  const s1: number = flat;
  const s2: number = s1 + lower * angle;
  const s3: number = s2 + straight;
  const s4: number = s3 + upper * angle;
  if (s < 0) return { x: 0, y: s, z: 0 };
  if (s <= s1) return { x: 0, y: 0, z: s };
  if (s <= s2) {
    const phi: number = (s - s1) / lower;
    return {
      x: 0,
      y: lower * (1 - Math.cos(phi)),
      z: s1 + lower * Math.sin(phi),
    };
  }
  const z2: number = s1 + lower * Math.sin(angle);
  const y2: number = lower * (1 - Math.cos(angle));
  if (s <= s3)
    return {
      x: 0,
      y: y2 + (s - s2) * Math.sin(angle),
      z: z2 + (s - s2) * Math.cos(angle),
    };
  const z3: number = z2 + straight * Math.cos(angle);
  const y3: number = y2 + straight * Math.sin(angle);
  if (s <= s4) {
    const phi: number = (s - s3) / upper;
    return {
      x: 0,
      y: y3 + upper * (Math.cos(angle - phi) - Math.cos(angle)),
      z: z3 + upper * (Math.sin(angle) - Math.sin(angle - phi)),
    };
  }
  const end: number = s4 + flat;
  const top: number = z3 + upper * Math.sin(angle);
  if (s <= end) return { x: 0, y: band.rise, z: top + (s - s4) };
  return { x: 0, y: band.rise - (s - end), z: top + flat };
}
