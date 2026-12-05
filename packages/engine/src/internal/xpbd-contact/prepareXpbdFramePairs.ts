import type { IAutoMoviePhysicalShapeBounds, IAutoMovieVector3 } from "@automovie/interface";

import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/** A bounded collider and the state of its body that bounds its motion. */
export interface IXpbdFrameCollider {
  readonly body: IXpbdFrameBody;
  bounds(): Bounds;
}

/** The motion state a collection reads once per collider. */
export interface IXpbdFrameBody {
  readonly dynamic: boolean;
  readonly center: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly angularVelocity: IAutoMovieVector3;
}

/**
 * Prepare the substep candidate pairs from one sort and sweep per horizon.
 *
 * As in Müller et al. 2020, "Detailed Rigid Body Simulation with Extended
 * Position Based Dynamics", section 3.5, a collection widens each collider's
 * bounds by twice its body's reach over the horizon: speed, angular speed
 * times the bounds' farthest corner from the body centre, and the gravity
 * drop. It sweeps the widened bounds with every body taken as dynamic, so a
 * body that wakes inside the horizon keeps its pairs.
 *
 * Each substep reads every collider's bounds once. While each lies inside
 * its widened bounds, the substep's pairs are the collected pairs whose
 * bounds overlap with closed boundaries and that hold a dynamic body:
 * exactly the pairs of {@link readXpbdContactCandidates} at that substep, in
 * the same ascending `i * n + j` order. A collider outside its widened
 * bounds, or a changed collider count, collects again from the bounds just
 * read.
 *
 * Per substep: n bounds reads, n containment tests and one overlap test per
 * collected pair. Per collection: one widened sort and sweep.
 *
 * @param horizon Seconds one collection is meant to cover, nonnegative.
 * @param gravity Gravity magnitude, metres per second squared.
 * @returns Reader of one substep's candidate pairs, ascending.
 */
export function prepareXpbdFramePairs(
  horizon: number,
  gravity: number,
): (colliders: readonly IXpbdFrameCollider[]) => number[] {
  const drop: number = 0.5 * gravity * horizon * horizon;
  let widened: Bounds[] = [];
  let collected: number[] = [];
  const current: Bounds[] = [];

  /** Widen the bounds just read and sweep them with every body responding. */
  const collect = (colliders: readonly IXpbdFrameCollider[]): void => {
    const proxies: Map<IXpbdFrameBody, { readonly dynamic: true }> = new Map();
    widened = colliders.map((collider: IXpbdFrameCollider, index: number): Bounds => {
      const { min, max }: Bounds = current[index]!;
      const { center, velocity, angularVelocity }: IXpbdFrameBody = collider.body;
      const reach: number = Math.hypot(
        Math.max(Math.abs(min.x - center.x), Math.abs(max.x - center.x)),
        Math.max(Math.abs(min.y - center.y), Math.abs(max.y - center.y)),
        Math.max(Math.abs(min.z - center.z), Math.abs(max.z - center.z)),
      );
      const speed: number =
        Math.hypot(velocity.x, velocity.y, velocity.z) +
        Math.hypot(angularVelocity.x, angularVelocity.y, angularVelocity.z) * reach;
      const margin: number = 2 * (speed * horizon + drop);
      return {
        min: { x: min.x - margin, y: min.y - margin, z: min.z - margin },
        max: { x: max.x + margin, y: max.y + margin, z: max.z + margin },
      };
    });
    collected = readXpbdContactCandidates(
      colliders.map((collider: IXpbdFrameCollider, index: number) => {
        let body = proxies.get(collider.body);
        if (body === undefined) proxies.set(collider.body, (body = { dynamic: true }));
        return { body, bounds: (): Bounds => widened[index]! };
      }),
    );
  };

  return (colliders: readonly IXpbdFrameCollider[]): number[] => {
    const n: number = colliders.length;
    current.length = n;
    let contained: boolean = widened.length === n;
    for (let index: number = 0; index < n; ++index) {
      const box: Bounds = (current[index] = colliders[index]!.bounds());
      if (!contained) continue;
      const { min, max }: Bounds = widened[index]!;
      const { min: low, max: high }: Bounds = box;
      contained =
        low.x >= min.x &&
        low.y >= min.y &&
        low.z >= min.z &&
        high.x <= max.x &&
        high.y <= max.y &&
        high.z <= max.z;
    }
    if (!contained) collect(colliders);
    const pairs: number[] = [];
    for (const code of collected) {
      const i: number = Math.floor(code / n);
      const j: number = code - i * n;
      const p: Bounds = current[i]!;
      const q: Bounds = current[j]!;
      if (
        (!colliders[i]!.body.dynamic && !colliders[j]!.body.dynamic) ||
        p.min.x > q.max.x ||
        q.min.x > p.max.x ||
        p.min.y > q.max.y ||
        q.min.y > p.max.y ||
        p.min.z > q.max.z ||
        q.min.z > p.max.z
      )
        continue;
      pairs.push(code);
    }
    return pairs;
  };
}
