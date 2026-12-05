import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { walkPoleCarriageRadians as radians } from "./walkPoleCarriageRadians";

/**
 * The unit line at an elevation, leaning `across` degrees from ahead toward
 * the trunk's middle from the carrying side, in the heading's frame.
 */
export function prepareWalkPoleCarriageLine(
  carrying: AutoMovieHumanSide,
): (elevation: number, across: number) => IAutoMovieVector3 {
  // The trunk's middle from the right side is toward +X (the left).
  const inward: number = carrying === "right" ? 1 : -1;
  return (elevation: number, across: number): IAutoMovieVector3 => {
    const level: number = Math.cos(radians(elevation));
    return {
      x: inward * level * Math.sin(radians(across)),
      y: Math.sin(radians(elevation)),
      z: level * Math.cos(radians(across)),
    };
  };
}
