import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeShield.Dimension;

/** The bowl from the flange to its top, in shares of the boss's radius and height. */
const BOWL: readonly (readonly [radius: number, height: number])[] = [
  [1, 0.1],
  [0.985, 0.2],
  [0.95, 0.36],
  [0.88, 0.53],
  [0.77, 0.69],
  [0.62, 0.83],
  [0.43, 0.93],
  [0.22, 0.985],
];

/**
 * A hollow boss with the flange by which it is riveted to the board. One of foam is cast
 * with the board and has no rivets.
 */
export function drawShieldBoss(
  { material }: Readonly<AutoMovieArchetypeShield.IForm>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension> {
  const radius = quantity<Dimension>("bossRadius");
  const height = quantity<Dimension>("bossHeight");
  const wall = quantity<Dimension>("bossWall");
  const shell = AutoMovieArchetypeSketch.revolve<Dimension>([
    { x: 0, y: difference(height, wall) },
    ...[...BOWL].reverse().map(([out, up]) => ({
      x: difference(scaled(out, radius), wall), y: scaled(up, difference(height, wall)),
    })),
    { x: difference(radius, wall), y: 0 },
    { x: scaled(FLANGE, radius), y: 0 },
    { x: scaled(FLANGE, radius), y: scaled(0.7, wall) },
    { x: scaled(difference<Dimension>(FLANGE, 0.015), radius), y: wall },
    { x: scaled(1.03, radius), y: wall },
    ...BOWL.map(([out, up]) => ({ x: scaled(out, radius), y: scaled(up, height) })),
    { x: 0, y: height },
  ]);
  const rivet = AutoMovieArchetypeSketch.revolve<Dimension>(
    [[0, 0], [0.05, 0], [0.047, 0.018], [0.036, 0.032], [0.018, 0.04], [0, 0.042]].map(
      ([out, up]) => ({
        x: scaled(out!, radius),
        y: scaled(up!, radius),
      }),
    ),
  );
  return {
    part: "boss",
    form: AutoMovieArchetypeSketch.group<Dimension>([
      { form: shell },
      ...(material === "foam" ? [] : Array.from({ length: RIVETS }, (
        _,
        index,
      ) => ({
        form: rivet,
        turn: { y: quotient<Dimension>(scaled<Dimension>(360, sum<Dimension>(index, 0.5)), RIVETS) },
        reach: { x: scaled(scaled<Dimension>(0.5, sum<Dimension>(FLANGE, 1.03)), radius), y: scaled(0.9, wall) },
      }))),
    ]),
  };
}
/** How wide the flange lies on the board, of the boss's radius, and its rivets. */
const FLANGE: number = 1.24;

const RIVETS: number = 8;
