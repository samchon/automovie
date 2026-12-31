import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRepeat,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HULL_STRAKES } from "../vehicle-detail/HULL_STRAKES";
import { declareBars } from "../vehicle-structures/declareBars";

/**
 * A ship's hull under and over the water, ruled between five stations, and the
 * rail along its deck, open at the boarding gap.
 *
 * @param colors The ship's colours.
 * @param posts Where the rail's posts stand along the straight of the deck, or
 *   nothing where they stand at equal steps.
 * @param built What the hull is built of, which its visible sides show.
 */
export function declareShipHull(
  colors: Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>,
  posts: readonly Expr[] | undefined,
  built: AutoMovieArchetypeScenicShip.IForm["built"],
): {
  parts: Part[];
  /** The sides over the water with their strakes. */
  drawings: () => IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[];
  fits: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, Dimension>[];
  repeats: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension>[];
} {
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const deck: Expr = own("freeboard");
  const radius: Expr = own("railRadius");
  const stern: Expr = scaled<Dimension>(-0.5, own("length"));
  const stem: Expr = scaled<Dimension>(0.5, own("length"));
  const aft: Expr = scaled<Dimension>(-0.5, own("straight"));
  const fore: Expr = scaled<Dimension>(0.5, own("straight"));
  // Each station with its half-widths at the bottom, the water and the deck.
  const stations: readonly (readonly [z: Expr, bottom: Expr, water: Expr, deck: Expr])[] = [
    [stern, half("stemWidth"), half("runWidth"), half("sternWidth")],
    [aft, half("stemWidth"), half("quarterBeam"), half("beam")],
    [0, half("keelWidth"), half("waterline"), half("beam")],
    [fore, half("stemWidth"), half("quarterBeam"), half("beam")],
    [stem, half("stemWidth"), half("stemWidth"), half("stemWidth")],
  ];
  const ring = (
    z: Expr,
    low: Expr,
    lower: Expr,
    high: Expr,
    upper: Expr,
  ): Point[] => [
    { x: scaled<Dimension>(-1, lower), y: low, z },
    { x: scaled<Dimension>(-1, upper), y: high, z },
    { x: upper, y: high, z },
    { x: lower, y: low, z },
  ];
  // The rail and its posts stand on the deck's very edge, wholly inboard.
  const edge = (width: Dimension): Expr => difference<Dimension>(
    half(width),
    radius,
  );
  const at = (sign: number, x: Expr, y: Expr, z: Expr): Point => ({
    x: scaled<Dimension>(sign, x),
    y,
    z,
  });
  const top: Expr = sum<Dimension>(deck, own("railHeight"));
  const gate: Expr = scaled<Dimension>(0.5, own("gate"));
  const before: Expr = scaled<Dimension>(-1, gate);
  const runs: readonly {
    id: string;
    sign: 1 | -1;
    from: Expr;
    to: Expr;
    ends: readonly ("stern" | "stem")[];
  }[] = [
    { id: "starboard", sign: -1, from: aft, to: fore, ends: ["stern", "stem"] },
    { id: "port-aft", sign: 1, from: aft, to: before, ends: ["stern"] },
    { id: "port-fore", sign: 1, from: gate, to: fore, ends: ["stem"] },
  ];
  const ends = {
    stern: [stern, edge("sternWidth")],
    stem: [stem, edge("stemWidth")],
  } as const;
  const post = (id: string, sign: number, x: Expr, z: Expr): Part[] =>
    declareBars<Dimension>([
      {
        id,
        radius,
        from: { part: null, offset: at(sign, x, deck, z) },
        to: { part: null, offset: at(sign, x, top, z) },
        color: colors.rail,
      },
    ]);
  // Where the straight of the deck ends, as a share of the ship's length from its middle.
  const straight: Expr = scaled<Dimension>(
    0.5,
    quotient(own("straight"), own("length")),
  );
  const shares: readonly Expr[] = [
    0,
    difference<Dimension>(0.5, straight),
    0.5,
    sum<Dimension>(0.5, straight),
    1,
  ];
  /** The section at one station, up the port side and down the starboard one. */
  const straked = (water: Expr, upper: Expr) => {
    const port = HULL_STRAKES[built].map(([up, out]) => ({
      x: sum<Dimension>(
        sum<Dimension>(
          scaled<Dimension>(difference<never>(1, up), water),
          scaled<Dimension>(up, upper),
        ),
        out,
      ),
      y: scaled<Dimension>(up, deck),
    }));
    return [
      ...port,
      ...[...port].reverse().map(({ x, y }) => ({ x: scaled<Dimension>(-1, x), y })),
    ];
  };
  return {
    drawings: () => [
      {
        part: "hull-topsides",
        form: AutoMovieArchetypeSketch.sweep<Dimension>({
          correspondence: "parameter",
          spine: {
            points: [{ x: 0, y: 0, z: stern }, { x: 0, y: 0, z: stem }],
            normal: { x: 1, y: 0, z: 0 },
          },
          stations: stations.map(([, , water, upper], order) => ({
            at: shares[order]!,
            section: { type: "polygon", points: straked(water, upper) },
          })),
        }),
      },
    ],
    parts: [
      {
        id: "hull-bottom",
        shape: {
          type: "loft",
          outer: stations.map(([z, bottom, water]) =>
            ring(z, scaled<Dimension>(-1, own("draft")), bottom, 0, water),
          ),
        },
        color: colors.bottom,
      },
      {
        id: "hull-topsides",
        shape: {
          type: "loft",
          outer: stations.map(([z, , water, upper]) => ring(z, 0, water, deck, upper)),
        },
        color: colors.hull,
      },
      ...runs.flatMap(({ id, sign, from, to, ends: closed }): Part[] => [
        {
          id: `rail-${id}`,
          shape: {
            type: "path",
            radius,
            points: [
              ...(closed.includes("stern") ? [at(sign, ends.stern[1], top, stern)] : []),
              at(sign, edge("beam"), top, from),
              at(sign, edge("beam"), top, to),
              ...(closed.includes("stem") ? [at(sign, ends.stem[1], top, stem)] : []),
            ],
          },
          color: colors.rail,
        },
        ...closed.flatMap((end) => post(`post-${id}-${end}`, sign, ends[end][1], ends[end][0])),
        // Its copies stand along the straight of the deck.
        ...(posts === undefined ? post(`post-${id}`, sign, edge("beam"), 0) : []),
      ]),
      ...(posts ?? []).flatMap((z, k) =>
        post(`post-starboard-${k}`, -1, edge("beam"), z).concat(
          post(`post-port-${k}`, 1, edge("beam"), z),
        ),
      ),
      ...(posts === undefined
        ? []
        : [
            ...post("post-port-gate-aft", 1, edge("beam"), before),
            ...post("post-port-gate-fore", 1, edge("beam"), gate),
          ]),
      ...declareBars<Dimension>([
        {
          // Between the two sides' rails.
          id: "rail-stern",
          radius,
          from: {
            part: null,
            offset: at(-1, difference<Dimension>(ends.stern[1], radius), top, stern),
          },
          to: {
            part: null,
            offset: at(1, difference<Dimension>(ends.stern[1], radius), top, stern),
          },
          color: colors.rail,
        },
      ]),
    ],
    // The posts end in the middle of the rail, whose runs meet at the stern and the stem.
    fits: [
      {
        parts: [
          ...runs.flatMap(({ id, ends: closed }) => [
            `rail-${id}`,
            ...closed.map((end) => `post-${id}-${end}`),
            ...(posts === undefined ? [`post-${id}`] : []),
          ]),
          ...(posts ?? []).flatMap((_, k) => [`post-starboard-${k}`, `post-port-${k}`]),
          ...(posts === undefined ? [] : ["post-port-gate-aft", "post-port-gate-fore"]),
          "rail-stern",
        ],
        depth: radius,
      },
    ],
    repeats:
      posts === undefined
        ? runs.map(({ id, from, to }) => ({
            parts: [`post-${id}`],
            at: { part: null, offset: { z: from } },
            course: {
              type: "line" as const,
              along: "z" as const,
              align: "min" as const,
              length: difference<Dimension>(to, from),
            },
            spacing: { most: own("postSpacing") },
          }))
        : [],
  };
}
type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** Half of a width. */
const half = (width: Dimension): Expr => scaled<Dimension>(
  0.5,
  quantity<Dimension>(width),
);
