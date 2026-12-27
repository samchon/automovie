import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Length<D extends string> = IDetailForm.Length<D>;
type Point<D extends string> = Readonly<Record<"x" | "y", Length<D>>>;

/** Steps out of the wall and up, in shares of the wall's thickness. */
type Edge = readonly (readonly [out: number, up: number])[];

/** How the wall ends, from its outer edge to its inner one. */
const RIMS = {
  bead: [
    [-1.8, -2.24],
    [-1.2, -2.4],
    [-0.35, -2.05],
    [0, -1.2],
    [-0.35, -0.35],
    [-1.2, 0],
  ],
  band: [
    [-0.4, -1.4],
    [0, -1.1],
    [0, -0.3],
    [-0.25, 0],
    [-0.85, 0],
    [-1, -0.25],
  ],
  lips: [
    [0, -0.4],
    [-0.12, -0.1],
    [-0.4, 0],
    [-0.75, -0.04],
    [-1, -0.3],
  ],
  cut: [
    [0, 0],
    [-1, 0],
  ],
} as const satisfies Readonly<Record<string, Edge>>;

/** A band round the foot, from the outer edge up. */
const BANDED_FOOT: Edge = [
  [0, 0],
  [0.35, 0.15],
  [0.35, 1.6],
  [0, 1.9],
];

/**
 * Turned walls drawn from the stations of their own cells: the corners between the stations
 * are rounded, and the rim and the foot are finished.
 */
export function drawFlares<Id extends string, D extends string>(
  { parts }: IAutoMovieModelDeclaration<Id, D>,
  finishes: Readonly<Record<string, { readonly rim: keyof typeof RIMS; readonly banded?: boolean }>>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] {
  return parts.flatMap(({ id, shape }) => {
    const finish = finishes[id];
    if (!finish || shape.type !== "tube") return [];
    const { stations } = shape;
    const first = stations[0]!;
    const before = stations.at(-2)!;
    const last = stations.at(-1)!;
    const edge = (
      steps: Edge,
      { y, outer, inner = 0 }: typeof first,
    ): Point<D>[] => {
      const wall = difference<D>(outer, inner);
      return steps.map(([out, up]) => ({ x: sum(outer, scaled(out, wall)), y: sum(y, scaled(up, wall)) }));
    };
    const foot = edge(finish.banded ? BANDED_FOOT : [[0, 0]], first);
    const outside = rounded<D>(stations.map(({ y, outer }) => ({ x: outer, y })));
    const rim = edge(RIMS[finish.rim], last);
    const mouth = last.inner ?? 0;
    // A cup without a bore ends in a bowl over the station before its rim.
    const inside = first.inner === undefined
      ? rounded<D>([
          { x: 0, y: before.y },
          { x: scaled(0.6, mouth), y: mix(0.1, before.y, last.y) },
          { x: scaled(0.95, mouth), y: mix(0.55, before.y, last.y) },
          { x: mouth, y: last.y },
        ])
      : rounded<D>(stations.map(({ y, inner = 0 }) => ({ x: inner, y })));
    return [{
      part: id,
      form: Sketch.revolve<D>([
        ...foot, ...outside.slice(1, -1), ...rim, ...inside.slice(0, -1).reverse(),
        ...(first.inner === undefined ? [] : [foot[0]!]),
      ]),
    }];
  });
}

/** The line between its ends with every corner cut twice, a quarter from it each time. */
function rounded<D extends string>(
  points: readonly Point<D>[],
  rounds: number = 2,
): readonly Point<D>[] {
  if (rounds === 0) return points;
  const between = (share: number, from: Point<D>, to: Point<D>): Point<D> =>
    ({ x: mix(share, from.x, to.x), y: mix(share, from.y, to.y) });
  return rounded(
    points.flatMap((point, i) => {
      const before = points[i - 1];
      const after = points[i + 1];
      return before && after
        ? [between(0.75, before, point), between(0.25, point, after)]
        : [point];
    }),
    rounds - 1,
  );
}

function mix<D extends string>(
  share: number,
  from: Length<D>,
  to: Length<D>,
): Length<D> {
  return sum(scaled(1 - share, from), scaled(share, to));
}
