import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieProfilePoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { cross } from "../../vectors/vector3/cross";
import { sampleModelOutline } from "./sampleModelOutline";

/** The straight part of a limb, where both its edges bound it. */
export interface IModelLimb {
  /**
   * Its middle in the part's frame, halfway through the depth: `+X` along its
   * centre line toward the greater coordinate.
   */
  readonly frame: IAutoMovieRigidTransform;

  /** Length of its centre line, metres. */
  readonly length: number;

  /**
   * Diameter a hand wraps, metres: that of the circle whose perimeter is the mean
   * section's. A grip that pinches two sides takes the distance between them
   * instead.
   */
  readonly aperture: number;
}

/**
 * The limb of an extrusion between one of its holes and its outline.
 *
 * Its centre line joins the midpoints of two chords across it, as the chordal
 * axis does (Prasad, "Rectification of the Chordal Axis Transform",
 * `https://www.osti.gov/servlets/purl/977914`, Definition 2). The chords stand
 * at the ends of the overlap of two edges, as `b2ClipPolygons` of Box2D
 * `8c66146` (`src/manifold.c`) clips two facing ones: the hole's edge whose
 * normal lies most along `side`, as `b2CollidePolygons` there picks an edge, and
 * the outline's edge across from its middle.
 *
 * A hand wraps handles of other sections as it wraps a round one of equal
 * perimeter (Cochran and Riley 1986, "The Effects of Handle Shape and Size on
 * Exerted Forces", Human Factors 28(3)); the 2010 ADA Standards likewise size a
 * round handrail by its diameter (505.7.1) and any other by its perimeter
 * (505.7.2).
 *
 * That the chords run along the part's axis is not from those sources.
 *
 * @throws {Error} If there is no such hole, or no two edges bound a limb there.
 */
export function stationModelLimb(
  shape: IAutoMovieModelShapeExtrusion,
  { hole, side, face }: IAutoMovieModelAnchor.ILimb,
): IModelLimb {
  const ring = shape.holes?.[hole];
  if (ring === undefined)
    throw new Error(
      `a limb beside hole ${hole} needs one of its ${shape.holes?.length ?? 0} holes`,
    );
  const sign: 1 | -1 = side.endsWith("max") ? 1 : -1;
  const across: "x" | "y" = side.startsWith("x") ? "x" : "y";
  const level: "x" | "y" = across === "x" ? "y" : "x";
  const inner: IModelEdge = faceSide(sampleModelOutline(ring), across, sign);
  const middle: number = (inner[0][level] + inner[1][level]) / 2;
  const from: number = crossAt(inner, middle, across, level);
  const outer: IModelEdge | undefined = edgesOf(sampleModelOutline(shape.outer))
    .filter(([a, b]: IModelEdge): boolean => a[level] > middle !== b[level] > middle)
    .map((edge: IModelEdge): readonly [IModelEdge, number] => [
      edge,
      sign * (crossAt(edge, middle, across, level) - from),
    ])
    .filter(([, reach]): boolean => reach > 0)
    .sort(([, a], [, b]): number => a - b)[0]?.[0];
  if (inner[0][level] === inner[1][level] || outer === undefined)
    throw new Error(`no two edges bound a limb on the ${side} of its hole ${hole}`);
  const ends: number[] = [
    Math.max(
      Math.min(inner[0][level], inner[1][level]),
      Math.min(outer[0][level], outer[1][level]),
    ),
    Math.min(
      Math.max(inner[0][level], inner[1][level]),
      Math.max(outer[0][level], outer[1][level]),
    ),
  ];
  const [low, high] = ends.map((at: number) => {
    const a: number = crossAt(inner, at, across, level);
    const b: number = crossAt(outer, at, across, level);
    return { at, across: (a + b) / 2, width: sign * (b - a) };
  }) as [IModelChordAcross, IModelChordAcross];
  if (!(low.width > 0 && high.width > 0 && high.at > low.at))
    throw new Error(`no two edges bound a limb on the ${side} of its hole ${hole}`);
  const rise: number = high.at - low.at;
  const length: number = Math.hypot(rise, high.across - low.across);
  const along: IAutoMovieVector3 = {
    x: 0,
    y: 0,
    z: 0,
    [level]: rise / length,
    [across]: (high.across - low.across) / length,
  };
  const out: IAutoMovieVector3 = { x: 0, y: 0, z: face === "z-max" ? 1 : -1 };
  return {
    frame: {
      position: {
        x: 0,
        y: 0,
        z: 0,
        [level]: (low.at + high.at) / 2,
        [across]: (low.across + high.across) / 2,
      },
      rotation: quaternionFromBasis(along, out, cross(along, out)),
    },
    length,
    aperture:
      (2 * (((low.width + high.width) / 2) * (rise / length) + shape.depth)) /
      Math.PI,
  };
}

type IModelEdge = readonly [IAutoMovieProfilePoint, IAutoMovieProfilePoint];

/** A chord across a limb at one level. */
interface IModelChordAcross {
  readonly at: number;
  readonly across: number;
  readonly width: number;
}

function edgesOf(ring: readonly IAutoMovieProfilePoint[]): IModelEdge[] {
  return ring.map(
    (point: IAutoMovieProfilePoint, i: number): IModelEdge => [
      point,
      ring[(i + 1) % ring.length]!,
    ],
  );
}

/** The edge of a ring whose normal out of it lies most along one side. */
function faceSide(
  ring: readonly IAutoMovieProfilePoint[],
  across: "x" | "y",
  sign: 1 | -1,
): IModelEdge {
  const turn: number = Math.sign(measurePlanarArea(ring)) * sign;
  let best: IModelEdge | undefined;
  let most: number = -Infinity;
  for (const edge of edgesOf(ring)) {
    const [a, b] = edge;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const facing: number = (turn * (across === "x" ? y : -x)) / Math.hypot(x, y);
    if (facing > most) {
      most = facing;
      best = edge;
    }
  }
  if (best === undefined) throw new Error("its hole has no edges");
  return best;
}

/** Where an edge's line stands at a level. */
function crossAt(
  [a, b]: IModelEdge,
  at: number,
  across: "x" | "y",
  level: "x" | "y",
): number {
  return (
    a[across] +
    ((b[across] - a[across]) * (at - a[level])) / (b[level] - a[level])
  );
}
