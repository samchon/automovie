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
 * no inside or no closed form here.
 *
 * A ball has a closed form. Every other solid is cut into tetrahedra from its lowest
 * corner, and the part of each below the plane is added with its sign, so a surface that is
 * not convex counts right. A cylinder lies between two prisms, and the answer between
 * theirs.
 */
export function submergeSolid(solid: IAutoMovieRigSolid): ISubmergible | null {
  switch (solid.kind) {
    case "sphere": {
      const { radius } = solid;
      const whole: number = (4 * Math.PI * radius * radius ** 2) / 3;
      return {
        whole: [whole, whole],
        surface: 4 * Math.PI * radius ** 2,
        arm: radius,
        below: (height) => {
          const depth: number = Math.min(
            2 * radius,
            Math.max(0, radius - height),
          );
          const volume: number = (Math.PI * depth ** 2 * (3 * radius - depth)) / 3;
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
      const [inner, outer] = [radius, radius / AutoMovieGeometryMath.cos(Math.PI / SIDES)].map(
        (one) => prism(one, halfLength),
      );
      return {
        whole: [inner!.whole[0], outer!.whole[1]],
        surface: outer!.surface,
        arm: outer!.arm,
        below: (height, x, y, z) => [
          inner!.below(height, x, y, z)[0],
          outer!.below(height, x, y, z)[1],
        ],
      };
    }
    case "capsule":
    case "terrain":
      return null;
  }
}

/** Sides of the prisms inside and around a cylinder. */
const SIDES: number = 64;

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

function prism(radius: number, half: number): ISubmergible {
  const points: Point[] = [
    [0, -half, 0],
    [0, half, 0],
  ];
  const indices: number[] = [];
  for (let side: number = 0; side < SIDES; ++side) {
    const angle: number = (2 * Math.PI * side) / SIDES;
    const [x, z] = [
      radius * AutoMovieGeometryMath.cos(angle),
      radius * AutoMovieGeometryMath.sin(angle),
    ];
    points.push([x, -half, z], [x, half, z]);
    const [low, high] = [2 + 2 * side, 3 + 2 * side];
    const [nextLow, nextHigh] = [
      2 + 2 * ((side + 1) % SIDES),
      3 + 2 * ((side + 1) % SIDES),
    ];
    indices.push(
      0,
      low,
      nextLow,
      1,
      nextHigh,
      high,
      low,
      high,
      nextHigh,
      low,
      nextHigh,
      nextLow,
    );
  }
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
  const whole: number = faces.reduce(
    (sum, face) => sum + signed(points[0]!, face),
    0,
  );
  const surface: number = faces.reduce((sum, face) => {
    const [a, b, c] = [0, 1, 2].map(
      (corner) => points[indices[3 * face + corner]!]!,
    );
    const [u, v] = [b!, c!].map((to) =>
      to.map((value, axis) => value - a![axis]!),
    );
    const [x, y, z] = [
      u![1]! * v![2]! - u![2]! * v![1]!,
      u![2]! * v![0]! - u![0]! * v![2]!,
      u![0]! * v![1]! - u![1]! * v![0]!,
    ];
    return sum + Math.sqrt(x ** 2 + y ** 2 + z ** 2) / 2;
  }, 0);
  return {
    whole: [whole, whole],
    surface,
    arm: Math.max(
      ...points.map(([x, y, z]) => Math.sqrt(x ** 2 + y ** 2 + z ** 2)),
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
