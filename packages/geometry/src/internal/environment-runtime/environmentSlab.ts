import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

import { convexForm } from "../model-form/convexForm";
import { environmentFrame } from "./environmentFrame";
import { environmentSolid } from "./environmentSolid";

/**
 * Build the convex solid between two flat faces over one plan.
 *
 * @param corners Corners of a convex plan with the heights of the lower and the upper face there, metres. Where
 *   both are one, the faces meet.
 */
export function environmentSlab(
  id: string, finish: IAutoMovieEnvironmentFinish,
  corners: readonly { readonly x: number; readonly z: number; readonly low: number; readonly high: number }[],
): ReturnType<typeof environmentSolid> {
  function middle(values: readonly number[]): number {
    return (Math.min(...values) + Math.max(...values)) / 2;
  }
  const centre = {
    x: middle(corners.map(({ x }) => x)),
    y: middle(corners.flatMap(({ low, high }) => [low, high])),
    z: middle(corners.map(({ z }) => z)),
  };
  const form = convexForm(
    corners.flatMap(({ x, z, low, high }) =>
      (low === high ? [low] : [low, high]).map((y) => ({
        x: x - centre.x,
        y: y - centre.y,
        z: z - centre.z,
      })),
    ),
  );
  return environmentSolid(id, finish, [form], environmentFrame(centre));
}
