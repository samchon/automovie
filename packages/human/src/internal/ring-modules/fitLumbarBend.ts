import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";

import type { ISection } from "./ISection";
import { halfFacetSupport } from "./halfFacetSupport";

/**
 * Fit the socket and its bevel to the inclined walls between ribs and shoulders.
 *
 * As Jolt finds the support of a convex hull, take the furthest projection on each face
 * normal. As pbrt bounds the motion of a point, include interior extrema of the rotation.
 * Both arcs here are planar, so the maximum is the aligned radius or an endpoint. A uniform
 * reduction about the chest pivot scales every projection by the same amount, even after
 * rotation.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the support of a
 * hull
 * @reference [pbrt-v4](https://github.com/mmp/pbrt-v4): the bounds of a moving point
 */
export function fitLumbarBend(
  socket: ISection,
  ribs: ISection,
  shoulders: ISection,
  cos: number,
  sin: number,
): ISection {
  const height: number = shoulders.centre.y - ribs.centre.y;
  if (height <= 0) return socket;
  const tangent: number = sin / cos;
  const ahead: number = Math.abs(shoulders.centre.z - ribs.centre.z);
  const aside: number = Math.abs(shoulders.centre.x - ribs.centre.x);
  const rise: number = socket.centre.y - ribs.centre.y;
  const bevel: number = socket.depth * Math.SQRT1_2;

  // The side hull has one face for each edge of either octagon. Its
  // support in the horizontal direction (u,v) varies linearly in height.
  function wall(u: number, v: number): number {
    function span(ring: ISection): number {
      const x: number = u * ring.depth;
      const z: number = v * ring.breadth;
      return Math.max(x, z, (x + z) * Math.SQRT1_2);
    }
    const base: number = span(ribs);
    const slope: number = (base - span(shoulders)) / height;
    const shift: number = (u * ahead + v * aside) / height;

    function support(w: number): number {
      const sagittal: number = AutoMovieGeometryMath.hypot(u, w);
      const lateral: number = v / AutoMovieGeometryMath.hypot(sagittal, v);
      // Reflection covers the signs of both horizontal coordinates.
      // Twist first. The absolute lateral coordinate moves on [lo, hi].
      // Pitch then sweeps the remaining radius in the sagittal plane.
      function vertex(x: number, y: number, z: number): number {
        const radial: number = AutoMovieGeometryMath.hypot(x, z);
        const lo: number = Math.max(0, z * cos - x * sin);
        const hi: number = x * cos <= z * sin ? radial : z * cos + x * sin;
        const target: number = lateral * AutoMovieGeometryMath.hypot(radial, y);
        const side: number = Math.max(lo, Math.min(hi, target));
        const fore: number = Math.sqrt((radial - side) * (radial + side));
        // If the normal and sagittal radius align within half a facet,
        // the unconstrained support is attained. Otherwise a pitch
        // endpoint binds. Maximize the remaining planar turn there.
        if (Math.abs(u * y - w * fore) <= tangent * (u * fore + w * y))
          return sagittal * AutoMovieGeometryMath.hypot(fore, y) + v * side;
        function endpoint(s: number): number {
          const a: number = Math.abs(u * cos + w * s);
          const b: number = w * cos - u * s;
          return b * y + halfFacetSupport(x, z, a, v, cos, sin);
        }
        return Math.max(endpoint(sin), endpoint(-sin));
      }
      function ring(depth: number, breadth: number, y: number): number {
        return Math.max(
          vertex(depth, y, 0),
          vertex(0, y, breadth),
          vertex(depth * Math.SQRT1_2, y, breadth * Math.SQRT1_2),
        );
      }
      return Math.max(
        ring(socket.depth, socket.breadth, rise),
        ring(bevel, socket.breadth * Math.SQRT1_2, rise + bevel),
      );
    }
    // Support is convex in the vertical coefficient, so only the two
    // extreme slopes of the reflected walls can bind.
    return (shift === 0
      ? support(slope)
      : Math.max(support(slope - shift), support(slope + shift))) / base;
  }
  const scale: number = 1 / Math.max(
    1,
    wall(1 / ribs.depth, tangent / ribs.breadth),
    wall(tangent / ribs.depth, 1 / ribs.breadth),
    wall(1 / shoulders.depth, tangent / shoulders.breadth),
    wall(tangent / shoulders.depth, 1 / shoulders.breadth),
  );
  return {
    centre: AutoMovieGeometryVector3.addScaled(
      ribs.centre,
      AutoMovieGeometryVectorsOperations.UP,
      scale * rise,
    ),
    depth: scale * socket.depth,
    breadth: scale * socket.breadth,
  };
}
