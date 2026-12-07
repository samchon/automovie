import type {
  AutoMovieHumanSexPair,
  IAutoMovieHumanChestWall,
} from "@automovie/interface";

/**
 * Women's and men's lines, Heinz et al. 2003, mm on mm of girth: depth R2
 * 0.38 and 0.49 (residual SD 14.5 and 15.3 mm), diameter R2 0.54 and 0.53
 * (12.4 and 14.3 mm).
 */
export const HUMAN_CHEST_WALL_LINES: AutoMovieHumanSexPair<IAutoMovieHumanChestWall.IWall> = [
  { depth: { a: 19.97, b: 0.1828 }, breadth: { a: 74.78, b: 0.2164 } },
  { depth: { a: -2.46, b: 0.2085 }, breadth: { a: 87.04, b: 0.2104 } },
];
