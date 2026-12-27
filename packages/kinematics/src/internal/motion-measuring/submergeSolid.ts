import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISubmergible } from "./ISubmergible";
import { shareBelow } from "./shareBelow";

/**
 * Prepare a solid for the volume that lies below a plane, or give `null` for one that has
 * no inside.
 *
 * A ball has a closed form. Every other solid is cut into tetrahedra from its lowest
 * corner, and the part of each below the plane is added with its sign, so a surface that is
 * not convex counts right. A cylinder and a capsule each lie between two such solids of flat
 * faces, and the answer between theirs.
 */
export function submergeSolid(solid: IAutoMovieRigSolid): ISubmergible | null {
  switch (solid.kind) {
    case "sphere": {
      const { radius } = solid;
      return {
        arm: radius,
        below: (height) => {
          const depth: number = Math.min(
            2 * radius,
            Math.max(0, radius - height),
          );
          const volume: number = (Math.PI * (depth * depth) * (3 * radius - depth)) / 3;
          return [volume, volume];
        },
      };
    }
    case "box": {
      const { x, y, z } = solid.halfExtents;
      return submergeFaces(
        [
          [x, y, z],
          [x, y, -z],
          [x, -y, z],
          [x, -y, -z],
          [-x, y, z],
          [-x, y, -z],
          [-x, -y, z],
          [-x, -y, -z],
        ],
        BOX,
      );
    }
    case "hull": {
      const { positions, indices } = AutoMovieGeometryMeshBuildingOperations.buildConvexHull(
        solid.points,
      );
      return submergeFaces(tuples(positions), [
        ...(indices ?? positions.keys()),
      ]);
    }
    case "mesh":
      return solid.closed
        ? submergeFaces(tuples(solid.positions), [...solid.indices])
        : null;
    case "cylinder": {
      const { radius, halfLength } = solid;
      const directions: readonly (readonly [number, number])[] = ringDirections();
      const indices: readonly number[] = latheIndices(2);
      return between(
        [radius, radius / AutoMovieGeometryMath.cos(Math.PI / SIDES)],
        (one) =>
          lathe(
            [
              [one, -halfLength],
              [one, halfLength],
            ],
            halfLength,
            directions,
            indices,
          ),
        (x, y, z) => radius * Math.sqrt(x * x + z * z) + halfLength * Math.abs(y),
        2 * Math.PI * (radius * radius) * halfLength,
      );
    }
    case "capsule": {
      const { radius, halfLength } = solid;
      const step: number = Math.PI / (2 * RINGS);
      // A chord of a circle comes nearer to its centre by the cosine of half its angle, along the
      // rings and across them.
      const near: number = AutoMovieGeometryMath.cos(Math.PI / SIDES) *
        AutoMovieGeometryMath.cos(step / 2);
      const directions: readonly (readonly [number, number])[] = ringDirections();
      const meridian: readonly (readonly [number, number, number])[] = [-1, 1].flatMap(
        (end: number) =>
          Array.from(
            { length: RINGS },
            (_, ring: number): readonly [number, number, number] => {
              const angle: number = step * (end < 0 ? ring + 1 - RINGS : ring);
              return [
                end,
                AutoMovieGeometryMath.cos(angle),
                AutoMovieGeometryMath.sin(angle),
              ];
            },
          ),
      );
      const indices: readonly number[] = latheIndices(meridian.length);
      return between(
        [radius, radius / near],
        (one) =>
          lathe(
            meridian.map(
              ([end, cos, sin]): readonly [number, number] => [
                one * cos,
                end * halfLength + one * sin,
              ],
            ),
            halfLength + one,
            directions,
            indices,
          ),
        (_x, y) => radius + halfLength * Math.abs(y),
        Math.PI * (radius * radius) * (2 * halfLength + (4 * radius) / 3),
      );
    }
    case "terrain":
      return null;
  }
}

/** Sides of the solids inside and around a round one. */
const SIDES: number = 64;

/** Rings from the side of a capsule to each of its poles. */
const RINGS: number = 8;

/** Triangles of a box, counterclockwise from outside, over the corners in the order above. */
const BOX: readonly number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4,
  6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];

type Point = readonly [number, number, number];

function tuples(positions: ArrayLike<number>): readonly Point[] {
  return Array.from({ length: positions.length / 3 }, (_, index) => [
    positions[3 * index]!,
    positions[3 * index + 1]!,
    positions[3 * index + 2]!,
  ]);
}

/**
 * What lies between a solid of flat faces inside of a round one and one around it. Where the
 * plane does not cut the round one, its own volume answers.
 *
 * @param radii The radius of the solid inside and of the one around.
 * @param reachOf How far the round one stands up and down from its origin along the plane's normal.
 * @param whole Volume of the round one.
 */
function between(
  radii: readonly [inside: number, around: number],
  shape: (radius: number) => ISubmergible,
  reachOf: (x: number, y: number, z: number) => number,
  whole: number,
): ISubmergible {
  const [inner, outer]: readonly [ISubmergible, ISubmergible] = [
    shape(radii[0]),
    shape(radii[1]),
  ];
  return {
    arm: outer.arm,
    below: (height, x, y, z) => {
      const reach: number = reachOf(x, y, z);
      if (height >= reach) return [0, 0];
      if (height <= -reach) return [whole, whole];
      return [inner.below(height, x, y, z)[0], outer.below(height, x, y, z)[1]];
    },
  };
}

/** Unit horizontal directions of a `SIDES`-sided ring around `Y`. */
function ringDirections(): readonly (readonly [number, number])[] {
  return Array.from({ length: SIDES }, (_, side: number): readonly [number, number] => {
    const angle: number = (2 * Math.PI * side) / SIDES;
    return [
      AutoMovieGeometryMath.cos(angle),
      AutoMovieGeometryMath.sin(angle),
    ];
  });
}

/** Triangle indices of a `SIDES`-sided lathe with `ringCount` rings. */
function latheIndices(ringCount: number): readonly number[] {
  const indices: number[] = [];
  const top: number = ringCount - 1;
  for (let side: number = 0; side < SIDES; ++side) {
    const own: number = 2 + ringCount * side;
    const next: number = 2 + ringCount * ((side + 1) % SIDES);
    indices.push(0, own, next, 1, next + top, own + top);
    for (let ring: number = 0; ring < top; ++ring) {
      const low: number = own + ring;
      const high: number = low + 1;
      const nextLow: number = next + ring;
      const nextHigh: number = nextLow + 1;
      indices.push(low, high, nextHigh, low, nextHigh, nextLow);
    }
  }
  return indices;
}

/**
 * A solid of flat faces about `Y`, whose rings have the same number of sides.
 *
 * @param rings The radius and the height of each ring, from the lowest on.
 * @param half The height of its upper middle, and the depth of its lower one.
 */
function lathe(
  rings: readonly (readonly [radius: number, height: number])[],
  half: number,
  directions: readonly (readonly [number, number])[],
  indices: readonly number[],
): ISubmergible {
  const points: Point[] = [
    [0, -half, 0],
    [0, half, 0],
  ];
  for (const [x, z] of directions)
    for (const [radius, height] of rings)
      points.push([radius * x, height, radius * z]);
  return submergeFaces(points, indices);
}

function submergeFaces(
  points: readonly Point[],
  indices: readonly number[],
): ISubmergible {
  const signed = (apex: Point, face: number): number => {
    const [a, b, c] = [0, 1, 2].map((corner): IAutoMovieVector3 => {
      const [x, y, z] = points[indices[3 * face + corner]!]!;
      return { x: x - apex[0], y: y - apex[1], z: z - apex[2] };
    });
    return (a!.x * (b!.y * c!.z -
      b!.z * c!.y) +
      a!.y * (b!.z * c!.x -
      b!.x * c!.z) +
      a!.z * (b!.x * c!.y -
      b!.y * c!.x)) /
      6;
  };
  const faces: readonly number[] = Array.from(
    { length: indices.length / 3 },
    (_, face) => face,
  );
  return {
    arm: Math.max(
      ...points.map(([x, y, z]) => Math.sqrt(x * x + y * y + z * z)),
    ),
    below: (height, x, y, z) => {
      const heights: readonly number[] = points.map(
        (point) => height + point[0] * x + point[1] * y + point[2] * z,
      );
      const least: number = Math.min(...heights);
      if (least >= 0) return [0, 0];
      const apex: number = heights.indexOf(least);
      let volume: number = 0;
      for (const face of faces) {
        const corners: readonly number[] = [0, 1, 2].map(
          (corner) => indices[3 * face + corner]!,
        );
        if (!corners.includes(apex))
          volume += signed(points[apex]!, face) * shareBelow([least, ...corners.map((
          corner,
        ) => heights[corner]!)]);
      }
      return [volume, volume];
    },
  };
}
