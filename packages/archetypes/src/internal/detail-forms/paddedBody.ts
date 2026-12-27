import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The next two axes in cyclic order, so that a section seen against its axis runs counterclockwise. */
const ACROSS = { x: ["y", "z"], y: ["z", "x"], z: ["x", "y"] } as const;

/** Sine of 22.5 degrees and its cosine. */
const LOW: number = Math.sqrt(2 - Math.SQRT2) / 2;
const HIGH: number = Math.sqrt(2 + Math.SQRT2) / 2;

/** Height and inset at each 22.5 degrees of a quarter circle, as shares of its radius. */
const ARC: readonly (readonly [height: number, inset: number])[] = [
  [0, 1],
  [1 - HIGH, 1 - LOW],
  [1 - Math.SQRT1_2, 1 - Math.SQRT1_2],
  [1 - LOW, 1 - HIGH],
  [1, 0],
];
/** Height and size of a shallow crown, a parabola, as shares of its height and its foot. */
const CROWN: readonly (readonly [height: number, size: number])[] = [
  [0.36, 0.8],
  [0.64, 0.6],
  [0.84, 0.4],
  [0.96, 0.2],
  [1, 0.02],
];
/** Round the outline counterclockwise: its corners and, in each, how far the arc lies from both sides. */
const CORNERS: readonly (readonly [x: 1 | -1, y: 1 | -1, arc: readonly (readonly [number, number])[]])[] = [
  [1, 1, ARC.map(([a, b]) => [a, b])],
  [-1, 1, ARC.map(([a, b]) => [b, a])],
  [-1, -1, ARC.map(([a, b]) => [a, b])],
  [1, -1, ARC.map(([a, b]) => [b, a])],
];

export function paddedBody<D extends string>(
  { width, height, depth, round, corner = round, crown = 0, along = "y" }: AutoMovieArchetypeSketch.IPadded<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  type Length = IAutoMovieModelDeclaration.IExpression<D>;
  const size: Readonly<Record<"x" | "y" | "z", Length>> = {
    x: width,
    y: height,
    z: depth,
  };
  const [first, second] = ACROSS[along];
  const [u, v, length] = [size[first], size[second], size[along]];
  const wall = difference<D>(length, crown);
  const levels: (readonly [level: Length, inset: Length, size: number])[] = [
    ...ARC.map(([up, inset]) => [scaled<D>(up, round), scaled<D>(inset, round), 1] as const),
    ...[...ARC].reverse().map(([up, inset]) =>
      [difference<D>(wall, scaled(up, round)), scaled<D>(inset, round), 1] as const),
    ...(crown === 0 ? [] : CROWN.map(([up, size]) =>
      [up === 1 ? length : sum<D>(wall, scaled(up, crown)), round, size] as const)),
  ];
  // Every level moves the outline in by its inset, which leaves so much less of the corners' radius.
  const place = (
    sign: number,
    side: Length,
    inset: Length,
    from: number,
  ): Length =>
    scaled(
      sign,
      difference(
        difference(scaled(0.5, side), inset),
        scaled(from, {
          operator: "max",
          left: difference(corner, inset),
          right: scaled(0.05, corner),
        }),
      ),
    );
  return { type: "sweep", sweep: {
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: 0, [along]: scaled<D>(-0.5, length) },
        { x: 0, y: 0, z: 0, [along]: scaled<D>(0.5, length) },
      ],
      normal: { x: 0, y: 0, z: 0, [first]: 1 },
    },
    stations: levels.map(([level, inset, size]) => ({ at: quotient(level, length), section: {
      type: "polygon",
      points: CORNERS.flatMap(([x, y, arc]) => arc.map(([a, b]) =>
        ({ x: place(size * x, u, inset, a), y: place(size * y, v, inset, b) }))),
    } })),
  } };
}
