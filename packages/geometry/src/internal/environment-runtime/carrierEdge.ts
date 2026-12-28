import type {
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentFrame } from "./environmentFrame";
import { supportArea } from "./supportArea";

/**
 * Read the edge of a site over which one leaves a car, or `null` where the model has
 * no site of that id with an area.
 *
 * An area that stands is an opening, which one leaves over its lowest edge under the
 * height of the area. One that lies is a floor, left over the edge that lies nearest the
 * outside of the car.
 */
export function carrierEdge(
  { scene }: IEnvironmentInput.IModel,
  id: string,
  box: IAutoMovieModelProducts.IExtent,
): ICarrierEdge | null {
  const site = scene.affordances?.find((one) => one.id === id);
  const area = site && supportArea(site);
  if (!area) return null;
  const within = prepareCompose(area.frame);
  const xs: number[] = area.outline.map(({ x }) => x);
  const zs: number[] = area.outline.map(({ z }) => z);
  const [left, right]: [number, number] = [Math.min(...xs), Math.max(...xs)];
  const [back, front]: [number, number] = [Math.min(...zs), Math.max(...zs)];
  const middle: IAutoMovieVector3 = {
    x: (left + right) / 2,
    y: 0,
    z: (back + front) / 2,
  };
  const normal: IAutoMovieVector3 = rotateVector(area.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  // It stands where it is nearer to upright than to level.
  const stands: boolean = Math.abs(normal.y) < Math.SQRT1_2;
  let best: ICarrierEdge | null = null;
  let least: number = Infinity;
  for (
    const [turn, x, z] of
    [
      [0, 0, 1],
      [90, 1, 0],
      [180, 0, -1],
      [-90, -1, 0],
    ] as const
  ) {
    const edge: IAutoMovieRigidTransform = within(
      environmentFrame(
        {
          x: x ? (x > 0 ? right : left) : middle.x,
          y: 0,
          z: z ? (z > 0 ? front : back) : middle.z,
        },
        turn,
      ),
    );
    const out: IAutoMovieVector3 = rotateVector(edge.rotation, {
      x: 0,
      y: 0,
      z: 1,
    });
    const width: number = x ? front - back : right - left;
    if (stands) {
      if (out.y >= least) continue;
      least = out.y;
      // Up runs from the edge into the opening, and the way out along its normal.
      best = {
        frame: prepareCompose(edge)({ position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT }),
        width,
        height: x ? right - left : front - back,
      };
      continue;
    }
    const outside: IAutoMovieVector3 = {
      x: out.x > 0 ? box.max.x : box.min.x,
      y: out.y > 0 ? box.max.y : box.min.y,
      z: out.z > 0 ? box.max.z : box.min.z,
    };
    const inside: number = dot(outside, out) - dot(edge.position, out);
    if (inside >= least) continue;
    least = inside;
    const clearHeight: number | null =
      site.height !== undefined && site.height > 0 && site.height < Infinity
        ? site.height
        : null;
    best = { frame: edge, width, height: clearHeight };
  }
  return best;
}

/** Takes the outward side of an edge downward and the normal of its area along the way. */
const UPRIGHT: IAutoMovieQuaternion = prepareAxisAngle({ x: 1, y: 0, z: 0 })(
  -90,
);
