import type {
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  powBinary64,
  writeSineCosine,
} from "../binary64/binary64Operations";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { strewTriangles } from "./strewTriangles";

/**
 * Prepare a reader that turns draws in `[0, 1)` into a place, evenly over the
 * region. Each draw is asked by a number of its own.
 *
 * @returns Null for an outline or a surface without area.
 */
export function strewPlace(
  over: IAutoMoviePopulationLayoutScatter["over"],
): ((draw: (salt: number) => number) => IAutoMovieVector3) | null {
  if ("radii" in over) {
    const { x, y, z } = over.radii;
    const trig: Float64Array = new Float64Array(2);
    return (draw): IAutoMovieVector3 => {
      // The volume within a radius grows with its cube, and a ball's area evenly with the height.
      const radius: number = powBinary64(draw(RADIUS), 1 / 3);
      const height: number = draw(HEIGHT) * 2 - 1;
      const ring: number = radius * Math.sqrt(1 - height * height);
      const angle: number = draw(ANGLE) * Math.PI * 2;
      writeSineCosine(angle, trig, 0);
      return {
        x: trig[1]! * ring * x,
        y: height * radius * y,
        z: trig[0]! * ring * z,
      };
    };
  }
  if ("triangles" in over) return strewTriangles(over.points, over.triangles);
  const { height = 0 } = over;
  function rise(draw: (salt: number) => number): number {
    return height === 0 ? 0 : draw(HEIGHT) * height;
  }
  if ("radius" in over) {
    const trig: Float64Array = new Float64Array(2);
    return (draw): IAutoMovieVector3 => {
      // The root spreads members evenly over the area of the disk.
      const radius: number = Math.sqrt(draw(RADIUS)) * over.radius;
      writeSineCosine(draw(ANGLE) * Math.PI * 2, trig, 0);
      const x: number = trig[1]! * radius;
      const z: number = trig[0]! * radius;
      return { x, y: rise(draw), z };
    };
  }
  const plan = (
    ring: readonly IAutoMoviePopulationLayoutScatter.ICorner[],
  ): IAutoMovieVector2[] => ring.map(({ x, z }) => ({ x, y: z }));
  const region = triangulateRegion(
    plan(over.outline),
    (over.holes ?? []).map(plan),
    "outline of a scatter",
  );
  if (!region.success) return null;
  const place = strewTriangles(
    region.value.points.map(({ x, y }) => ({ x, y: 0, z: y })),
    region.value.triangles,
  );
  return place && ((draw) => ({ ...place(draw), y: rise(draw) }));
}

const RADIUS: number = 0x72616469;
const ANGLE: number = 0x616e676c;
const HEIGHT: number = 0x68656967;
