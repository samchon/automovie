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
 * @param shape The kind's shape with the author's changes.
 * @returns The sections of a solid `loft`.
 * @todo A fuller waits for a solid `loft` of sections that are not convex.
 */
export function swordBladeSections(
  shape: AutoMovieArchetypeSword.IShape,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelShapeLoft, Dimension>["outer"] {
  const length = quantity<Dimension>("bladeLength");
  const width = quantity<Dimension>("bladeWidth");
  const start: number = 1 - shape.pointLength;
  const half: number = 0.5 * shape.edgeThickness;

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
    return (
      [
        [half, 0.5],
        [ridge, shape.ridge],
        [back, -0.5],
        [-back, -0.5],
        [-ridge, shape.ridge],
        [-half, 0.5],
      ] as const
    ).map(([x, share]) => {
      const z: Bind = across(share);
      return { x, y: height(z), z };
    });
  };

  const { narrowing, thinning, pointFullness } = shape;
  const rounded: number = narrowing * pointFullness;
  return [
    ...(shape.curve > 0 ? BENDS : [0, 1]).map((share) =>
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
      { x: half, y: length, z: half },
      { x: half, y: length, z: 0 },
      { x: half, y: length, z: -half },
      { x: -half, y: length, z: -half },
      { x: -half, y: length, z: 0 },
      { x: -half, y: length, z: half },
    ],
  ];
}
