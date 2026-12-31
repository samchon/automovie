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
  let lateral: boolean = false;
  let limit: number = 0;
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
      lateral = x !== 0;
      limit = lateral ? (x > 0 ? right : left) : (z > 0 ? front : back);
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
    lateral = x !== 0;
    limit = lateral ? (x > 0 ? right : left) : (z > 0 ? front : back);
    const clearHeight: number | null =
      site.height !== undefined && site.height > 0 && site.height < Infinity
        ? site.height
        : null;
    best = { frame: edge, width, height: clearHeight };
  }
  if (!best) return null;
  // Only consecutive vertices on the supporting line form a usable threshold.
  // Start away from it so a split at the ring closure cannot divide one edge.
  const axis = lateral ? "x" : "z";
  const across = lateral ? "z" : "x";
  const ring = area.outline;
  const first = ring.findIndex((point) => point[axis] !== limit);
  if (first < 0) return null;
  let low: number = Infinity;
  let high: number = -Infinity;
  let width: number = 0;
  let centre: number = 0;
  for (let i: number = 1; i <= ring.length; ++i) {
    const point = ring[(first + i) % ring.length]!;
    if (point[axis] === limit) {
      low = Math.min(low, point[across]);
      high = Math.max(high, point[across]);
    } else {
      if (high - low > width) {
        width = high - low;
        centre = (low + high) / 2;
      }
      low = Infinity;
      high = -Infinity;
    }
  }
  if (width <= 0) return null;
  const position = within(environmentFrame({ ...middle, [axis]: limit, [across]: centre })).position;
  return { ...best, width, frame: { position, rotation: best.frame.rotation } };
}

/** Takes the outward side of an edge downward and the normal of its area along the way. */
const UPRIGHT: IAutoMovieQuaternion = prepareAxisAngle({ x: 1, y: 0, z: 0 })(
  -90,
);
