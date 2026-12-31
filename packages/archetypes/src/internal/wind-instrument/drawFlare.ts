import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Length<D extends string> = IDetailForm.Length<D>;

/** Steps out of the wall's outer edge and up, in shares of the wall's thickness. */
type Step = readonly [out: number, up: number];

interface IRim {
  /** Where the outer edge of the wall ends, inside the rim. */
  readonly wall: Step;

  /** The rim's own outline, up its outside and down its inside. A wall without one is cut off. */
  readonly ring?: readonly Step[];
}

/** How the wall ends, from its outer edge at the mouth. */
const RIMS = {
  bead: {
    wall: [-0.4, -1.2],
    ring: [
      [-0.9, -2.4],
      [-0.26, -2.05],
      [0, -1.2],
      [-0.26, -0.35],
      [-0.9, 0],
      [-1.54, -0.35],
      [-1.8, -1.2],
      [-1.54, -2.05],
    ],
  },
  band: {
    wall: [0, -0.7],
    ring: [
      [-0.4, -1.4],
      [0, -1.1],
      [0, -0.3],
      [-0.25, 0],
      [-0.85, 0],
      [-1, -0.25],
      [-1, -1.1],
    ],
  },
  lips: {
    wall: [0, -0.4],
    ring: [
      [-0.5, -0.8],
      [0, -0.4],
      [-0.12, -0.1],
      [-0.4, 0],
      [-0.75, -0.04],
      [-1, -0.3],
    ],
  },
  cut: { wall: [0, 0] },
} as const satisfies Readonly<Record<string, IRim>>;

/** A band round the foot, up its outside and down inside the wall. */
const BANDED_FOOT: readonly Step[] = [
  [0, 0],
  [0.35, 0.15],
  [0.35, 1.6],
  [0, 1.9],
  [-0.5, 1.9],
  [-0.5, 0],
];

/** The hollow of a cup from its lips down: shares of the mouth's radius and of the cup's height. */
const BOWL: readonly (readonly [radius: number, height: number])[] = [
  [0.97, 0.7],
  [0.89, 0.47],
  [0.75, 0.28],
  [0.55, 0.14],
  [0.3, 0.07],
  [0, 0.05],
];

/**
 * A turned wall through the stations of its own cell, which passes them without a bend, with its
 * rim and its foot finished.
 *
 * @param stations Two or more heights from low to high with the outer and the inner radius. Without
 *   an inner radius at the foot the wall is solid up to the station before its rim, and a bowl from
 *   there on.
 * @param finish How its rim ends, and whether a band lies round its foot.
 */
export function drawFlare<D extends string>(
  stations: readonly IStation<D>[],
  finish: { readonly rim: keyof typeof RIMS; readonly banded?: boolean },
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing["form"], D> {
  const first = stations[0]!;
  const before = stations.at(-2)!;
  const last = stations.at(-1)!;
  const { wall: end, ring }: IRim = RIMS[finish.rim];
  const mouth = last.inner ?? 0;
  const wall = difference<D>(last.outer, mouth);
  const edge = (steps: readonly Step[], { y, outer }: IStation<D>, thickness: Length<D>) =>
    steps.map(([out, up]) => ({
      x: sum(outer, scaled(out, thickness)),
      y: sum(y, scaled(up, thickness)),
    }));
  const closed = (points: ReturnType<typeof edge>) =>
    AutoMovieArchetypeSketch.revolve<D>([...points, points[0]!]);
  const foot = finish.banded
    ? [{ form: closed(edge(BANDED_FOOT, first, difference(first.outer, first.inner ?? 0))) }]
    : [];
  if (first.inner === undefined) {
    const height = difference<D>(last.y, before.y);
    return AutoMovieArchetypeSketch.group<D>([
      { form: smoothWall(stations.slice(0, -1)) },
      {
        form: AutoMovieArchetypeSketch.revolve<D>([
          { x: before.outer, y: before.y },
          ...edge(ring?.slice(1) ?? [[0, 0], [-1, 0]], last, wall),
          ...BOWL.map(([radius, up]) => ({
            x: scaled(radius, mouth),
            y: sum(before.y, scaled(up, height)),
          })),
        ]),
      },
      ...foot,
    ]);
  }
  const [out, up] = end;
  const within = (radius: Length<D>): Length<D> => out ? sum(radius, scaled(out, wall)) : radius;
  return AutoMovieArchetypeSketch.group<D>([
    {
      form: smoothWall([
        ...stations.slice(0, -1),
        {
          y: up ? sum(last.y, scaled(up, wall)) : last.y,
          outer: within(last.outer),
          inner: within(mouth),
        },
      ]),
    },
    ...(ring ? [{ form: closed(edge(ring, last, wall)) }] : []),
    ...foot,
  ]);
}

interface IStation<D extends string> {
  readonly y: Length<D>;
  readonly outer: Length<D>;
  readonly inner?: Length<D>;
}

/** The wall round `+Y` as one sweep whose sides pass every station without a bend. */
function smoothWall<D extends string>(
  stations: readonly IStation<D>[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  const from = stations[0]!.y;
  const to = stations.at(-1)!.y;
  const length = difference<D>(to, from);
  return AutoMovieArchetypeSketch.sweep<D>({
    spine: {
      points: [from, to].map((y) => ({ x: 0, y, z: 0 })),
      normal: { x: 1, y: 0, z: 0 },
    },
    walls: "smooth",
    stations: stations.map(({ y, outer, inner }, i) => ({
      at: i === 0 ? 0 : i === stations.length - 1 ? 1 : quotient(difference(y, from), length),
      section: circle(outer),
      ...(inner === undefined ? {} : { holes: [circle(inner)] }),
    })),
  });
}

function circle<D extends string>(radius: Length<D>) {
  return {
    type: "superellipse" as const,
    right: radius,
    left: radius,
    up: radius,
    down: radius,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
  };
}
