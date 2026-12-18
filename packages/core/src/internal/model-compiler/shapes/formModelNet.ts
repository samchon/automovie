import type {
  IAutoMovieModelShapeNet,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { buildPolyhedron } from "../../mesh-building/buildPolyhedron";
import { canonicalRegion } from "../../planar-region/canonicalRegion";
import type { IModelForm } from "../IModelForm";
import type { IModelChord } from "./IModelChord";
import { transposeModelOutline } from "./transposeModelOutline";
import { crossModelOutline } from "./crossModelOutline";
import { isConvexRing } from "./isConvexRing";
import { sampleModelOutline } from "./sampleModelOutline";

/**
 * The drawn strings of a net, each a strip with flat ends.
 *
 * A net between four corners joins the points at equal fractions of opposite
 * edges, the grid that the transfinite map of Gmsh `cd8e5ab` (`TRAN_QUA`,
 * `src/mesh/meshGFaceTransfinite.cpp`) lays over a patch with straight edges. A
 * string bed is hatched by {@link crossModelOutline}.
 *
 * @throws {Error} If a size is invalid, the outline crosses itself or is not
 *   convex, or a row is too short for its two lowered ends.
 */
export function formModelNet(shape: IAutoMovieModelShapeNet): IModelForm {
  for (const [name, value] of [
    ["width", shape.width],
    ["depth", shape.depth],
  ] as const)
    if (!(value > 0 && value < Infinity))
      throw new Error(`its string ${name} of ${value} is no positive length`);
  const z: number = (shape.lap ?? 0) / 2;
  if (!Number.isFinite(z)) throw new Error(`its lap of ${shape.lap} is no length`);
  const strings: IAutoMovieVector3[][] =
    "corners" in shape ? knot(shape, z) : string(shape, z);
  if (strings.length === 0) throw new Error("its net holds no string");
  return {
    solids: [],
    drawn: {
      type: "mesh",
      mesh: buildPolyhedron(
        strings.flatMap((points: IAutoMovieVector3[]): IAutoMovieVector3[][] =>
          strip(points, shape.width, shape.depth),
        ),
      ),
    },
    surface: null,
    nested: null,
  };
}

/** Columns, then rows, between the four corners. */
function knot(
  shape: IAutoMovieModelShapeNet.IMesh,
  z: number,
): IAutoMovieVector3[][] {
  const { corners, pitch } = shape;
  if (corners.length !== 4)
    throw new Error(`its net has ${corners.length} corners, not four`);
  if (!(pitch > 0 && pitch < Infinity))
    throw new Error(`its pitch of ${pitch} is no positive length`);
  admit(corners);
  const [a, b, c, d] = corners as [
    IAutoMovieProfilePoint,
    IAutoMovieProfilePoint,
    IAutoMovieProfilePoint,
    IAutoMovieProfilePoint,
  ];
  return [
    ...rule([a, b], [d, c], pitch, z),
    ...rule([a, d], [b, c], pitch, -z),
  ];
}

/** Strings from equal fractions of one edge to those of the opposite edge. */
function rule(
  from: readonly [IAutoMovieProfilePoint, IAutoMovieProfilePoint],
  to: readonly [IAutoMovieProfilePoint, IAutoMovieProfilePoint],
  pitch: number,
  z: number,
): IAutoMovieVector3[][] {
  const longest: number = Math.max(
    ...[from, to].map(([a, b]): number => Math.hypot(b.x - a.x, b.y - a.y)),
  );
  const steps: number = Math.ceil(longest / pitch);
  return Array.from(
    { length: steps + 1 },
    (_: unknown, i: number): IAutoMovieVector3[] =>
      [from, to].map(
        ([a, b]): IAutoMovieVector3 => ({
          x: a.x + ((b.x - a.x) * i) / steps,
          y: a.y + ((b.y - a.y) * i) / steps,
          z,
        }),
      ),
  );
}

/** Columns, then rows, across an opening. */
function string(
  shape: IAutoMovieModelShapeNet.IBed,
  z: number,
): IAutoMovieVector3[][] {
  for (const count of [shape.columns, shape.rows])
    if (!Number.isInteger(count) || count < 0)
      throw new Error(`its ${count} strings are no whole number`);
  admit(sampleModelOutline(shape.outline));
  const { seat } = shape;
  if (
    seat !== undefined &&
    !(seat.length > 0 && seat.length < Infinity && Number.isFinite(seat.depth))
  )
    throw new Error("its strings' seat is no length and depth");
  return [
    ...crossModelOutline(shape.outline, shape.columns).map(
      ({ at, low, high }: IModelChord): IAutoMovieVector3[] => [
        { x: at, y: low, z },
        { x: at, y: high, z },
      ],
    ),
    ...crossModelOutline(transposeModelOutline(shape.outline), shape.rows).map(
      ({ at, low, high }: IModelChord): IAutoMovieVector3[] => {
        const row = (x: number, sunk: number): IAutoMovieVector3 => ({
          x,
          y: at,
          z: -z - sunk,
        });
        if (seat === undefined) return [row(low, 0), row(high, 0)];
        if (!(high - low > 2 * seat.length))
          throw new Error(
            `its row of ${high - low} m at ${at} is too short for two seats of ${seat.length}`,
          );
        return [
          row(low, seat.depth),
          row(low + seat.length, 0),
          row(high - seat.length, 0),
          row(high, seat.depth),
        ];
      },
    ),
  ];
}

/** Refuses an outline that crosses itself, bounds no area or turns inward. */
function admit(outline: readonly IAutoMovieProfilePoint[]): void {
  const region = canonicalRegion(outline, [], "outline");
  if (!region.success) throw new Error(readGeometryFailureReason(region));
  if (!isConvexRing(region.value.points))
    throw new Error("its net's outline is not convex");
}

/**
 * The faces of a strip through points that stand in one line seen along Z.
 * `width` lies across the line in the plane and `depth` along Z.
 */
function strip(
  points: readonly IAutoMovieVector3[],
  width: number,
  depth: number,
): IAutoMovieVector3[][] {
  const start: IAutoMovieVector3 = points[0]!;
  const end: IAutoMovieVector3 = points[points.length - 1]!;
  const dx: number = end.x - start.x;
  const dy: number = end.y - start.y;
  const scale: number = width / (2 * Math.hypot(dx, dy));
  const sections: IAutoMovieVector3[][] = points.map(
    ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3[] =>
      (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map(
        ([across, along]): IAutoMovieVector3 => ({
          x: x - across * dy * scale,
          y: y + across * dx * scale,
          z: z + (along * depth) / 2,
        }),
      ),
  );
  return [
    [...sections[0]!].reverse(),
    ...sections
      .slice(1)
      .flatMap((next: IAutoMovieVector3[], k: number): IAutoMovieVector3[][] =>
        next.map((_: IAutoMovieVector3, side: number): IAutoMovieVector3[] => [
          sections[k]![side]!,
          sections[k]![(side + 1) % 4]!,
          next[(side + 1) % 4]!,
          next[side]!,
        ]),
      ),
    sections[sections.length - 1]!,
  ];
}
