import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeSword.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Shares of the blade below its point at which a curved one is laid. */
const BENDS: readonly number[] = [0, 0.2, 0.4, 0.6, 0.8, 1];

/**
 * A blade from its shoulder at the origin to its point on `+Y`, the true edge
 * toward `+Z`.
 *
 * Every section is ground from its thickest place to the edge, and to the back
 * or to a second edge. A curved blade bulges toward its edge over the straight
 * line from shoulder to point, as a parabola that leaves the shoulder at the
 * slope of the turn that lays the point back.
 *
 * A `fuller` hollows both flats alike. Where the ridge lies in it, the ridge is its
 * bottom, so a blade keeps its section wherever the fuller has run out.
 *
 * @param shape The kind's shape with the author's changes.
 * @returns The sections of a solid `loft`.
 */
export function swordBladeSections(
  shape: AutoMovieArchetypeSword.IShape,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelShapeLoft, Dimension>["outer"] {
  const length = quantity<Dimension>("bladeLength");
  const width = quantity<Dimension>("bladeWidth");
  const start: number = 1 - shape.pointLength;
  const half: number = 0.5 * shape.edgeThickness;
  const { fuller, ridge: crest } = shape;

  /** Half the thickness and the place across of one flat's corners, from the edge to the back. */
  const flat = (at: number, ridge: number, back: number): readonly Corner[] => {
    const edges: readonly [Corner, Corner] = [
      [half, 0.5],
      [back, -0.5],
    ];
    if (fuller === null) return [edges[0], [ridge, crest], edges[1]];
    const thick = (share: number): number =>
      share >= crest
        ? half + ((ridge - half) * (0.5 - share)) / (0.5 - crest)
        : back + ((ridge - back) * (share + 0.5)) / (crest + 0.5);
    const front: number = fuller.place + 0.5 * fuller.width;
    const rear: number = fuller.place - 0.5 * fuller.width;
    const bottom: number = crest < front && crest > rear ? crest : fuller.place;
    const left: number =
      at >= fuller.ends
        ? 0
        : at <= fuller.full
          ? 1
          : (fuller.ends - at) / (fuller.ends - fuller.full);
    return [
      edges[0],
      ...(crest > front ? [[ridge, crest] as const] : []),
      [thick(front), front],
      [thick(bottom) * (1 - fuller.depth * left), bottom],
      [thick(rear), rear],
      ...(crest < rear ? [[ridge, crest] as const] : []),
      edges[1],
    ];
  };

  /** A section at a share of the length, its sizes shares of the shoulder's. */
  const section = (at: number, broad: number, thick: number, lean: number) => {
    const middle: Bind = sum(
      shape.curve * at * (1 - at),
      scaled(0.5 * shape.pointPlace * lean, width),
    );
    const across = (share: number): Bind => sum(
      middle,
      scaled(share * broad, width),
    );
    const ridge: number = 0.5 * shape.thickness * thick;
    const back: number = shape.double ? half : ridge * shape.spine;
    // The shoulder lies level on the guard once the blade is turned back.
    const height = (z: Bind): Bind =>
      at === 0 && shape.curve > 0
        ? scaled(-shape.curve, { operator: "/", left: z, right: length })
        : scaled(at, length);
    const corners: readonly Corner[] = flat(at, ridge, back);
    return [
      ...corners,
      ...corners.map(([x, share]): Corner => [-x, share]).reverse(),
    ].map(([x, share]) => {
      const z: Bind = across(share);
      return { x, y: height(z), z };
    });
  };

  const { narrowing, thinning, pointFullness } = shape;
  const rounded: number = narrowing * pointFullness;
  const bends: readonly number[] = shape.curve > 0 ? BENDS : [0, 1];
  const shares: readonly number[] =
    fuller === null
      ? bends
      : [
          ...new Set([
            ...bends,
            ...[fuller.full, fuller.ends]
              .map((at) => at / start)
              .filter((share) => share > 0 && share < 1),
          ]),
        ].sort((a, b) => a - b);
  const corners: number = flat(1, half, half).length;
  /** Places over the point's thickness, as many as one flat has corners. */
  const blunt: readonly number[] = Array.from(
    { length: corners },
    (_, k) => half * (1 - (2 * k) / (corners - 1)),
  );
  return [
    ...shares.map((share) =>
      section(
        share * start,
        1 - (1 - narrowing) * share,
        1 - (1 - thinning) * share,
        share * narrowing,
      ),
    ),
    section(
      start + 0.5 * shape.pointLength,
      rounded,
      thinning,
      rounded,
    ),
    // The very point is as blunt as an edge.
    [
      ...blunt.map((z) => ({ x: half, y: length, z })),
      ...blunt.map((z) => ({ x: -half, y: length, z })).reverse(),
    ],
  ];
}

/** Half the thickness, and the place across as a share of the width from the middle line. */
type Corner = readonly [half: number, share: number];
