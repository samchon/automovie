import type {
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentFrame } from "./environmentFrame";

/**
 * Read the edge of a site over which one leaves a car, or `null` where the model has
 * no measured site of that id.
 *
 * A doorway is its own edge. A surface is left over the one of its four edges that
 * lies nearest the outside of the car.
 */
export function carrierEdge(
  { scene }: IEnvironmentInput.IModel,
  id: string,
  box: IAutoMovieModelProducts.IExtent,
): ICarrierEdge | null {
  const site = scene.affordances?.find((one) => one.id === id);
  if (!site?.width) return null;
  const { width, height, depth } = site;
  const frame: IAutoMovieRigidTransform = {
    position: site.frame.translation,
    rotation: site.frame.rotation,
  };
  if (site.kind === "aperture")
    return height ? { frame, width, height } : null;
  if (site.kind !== "surface" || !depth) return null;
  const within = prepareCompose(frame);
  let best: ICarrierEdge | null = null;
  let least: number = Infinity;
  for (const [turn, x, z] of [[0, 0, 1], [90, 1, 0], [180, 0, -1], [-90, -1, 0]] as const) {
    const edge: IAutoMovieRigidTransform = within(
      environmentFrame({ x: x * width / 2, y: 0, z: z * depth / 2 }, turn),
    );
    const out: IAutoMovieVector3 = rotateVector(edge.rotation, { x: 0, y: 0, z: 1 });
    const outside: IAutoMovieVector3 = {
      x: out.x > 0 ? box.max.x : box.min.x,
      y: out.y > 0 ? box.max.y : box.min.y,
      z: out.z > 0 ? box.max.z : box.min.z,
    };
    const inside: number = dot(outside, out) - dot(edge.position, out);
    if (inside >= least) continue;
    least = inside;
    best = { frame: edge, width: x ? depth : width, height: null };
  }
  return best;
}
