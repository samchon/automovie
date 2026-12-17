import type { IXpbdFrameBody } from "./IXpbdFrameBody";
import type { IXpbdFrameCollider } from "./IXpbdFrameCollider";
import type { XpbdFramePairsBounds } from "./XpbdFramePairsBounds";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

/**
 * Prepare the substep candidate pairs from fat bounds kept across substeps.
 *
 * Müller et al. 2020, "Detailed Rigid Body Simulation with Extended Position
 * Based Dynamics", section 3.5 and Algorithm 2 (matching InteractiveComputerGraphics
 * PositionBasedDynamics `TimeStepController::collisionDetection`,
 * `Simulation/TimeStepController.cpp:91-93,189-193`, MIT), collect the pairs once per
 * step from bounds widened by `k · Δt · v` with `k = 2` and test them every
 * substep. Here a collider's speed bound is its body's linear speed plus its
 * angular speed times the bounds' farthest corner from the body centre, the
 * translational plus rotational motion bound of fcl
 * `include/fcl/math/motion/tbv_motion_bound_visitor-inl.h:183-212` (fcl
 * ae86ecd, BSD-3-Clause). The collected pairs are every
 * pair of distinct bodies whose fat bounds overlap, every body taken as
 * dynamic, so a body that wakes inside the horizon keeps its pairs.
 *
 * Each substep reads the bounds the caller read once for it (`boxes`, by
 * creation index), which detection and settlement share. A collider whose bounds
 * leave its fat bounds is widened again from the bounds just read, its pairs
 * dropped and queried again against the others' fat bounds, as box2d
 * `b2FinalizeBodiesTask` enlarges only a proxy whose bounds leave its fat
 * bounds and marks only that proxy moved for the pair query
 * (`src/solver.c:531-546`, box2d 4f5245d, MIT; its margin is
 * `b2ComputeShapeMargin`, `src/shape.c:36-89`), as bullet's
 * `btDbvtBroadphase::setAabb` (`btDbvtBroadphase.cpp:311-345`, bullet3
 * d3afe76, zlib) moves a leaf only when its box leaves the predicted volume,
 * and as Jolt finds colliding pairs once per collision step for its
 * integration substeps (`PhysicsSystem::JobFindCollisions`,
 * `Jolt/Physics/PhysicsSystem.cpp:910-990`, JoltPhysics 879106b, MIT). Every other fat
 * bound and pair stands, so the collected pairs stay exactly those whose fat
 * bounds overlap. A changed collider count collects from scratch.
 *
 * The substep's pairs are the collected pairs whose bounds overlap with
 * closed boundaries and that hold a dynamic body: exactly the pairs of
 * {@link readXpbdContactCandidates} at that substep, in the same ascending
 * `i * n + j` order.
 *
 * Per substep: no bounds read, n containment tests, one overlap test per
 * collected pair and, per escaped collider, one body read and n fat-bound
 * tests. Per collection: n body reads and one sort and sweep.
 *
 * @param horizon Seconds one fat bound is meant to cover, nonnegative.
 * @returns Reader of one substep's candidate pairs, ascending, from its
 *   colliders and their bounds by creation index.
 */
export function prepareXpbdFramePairs(
  horizon: number,
): (
  colliders: readonly IXpbdFrameCollider[],
  boxes: readonly XpbdFramePairsBounds[],
) => number[] {
  let fat: XpbdFramePairsBounds[] = [];
  let collected: number[] = [];

  /** Widen the bounds just read by twice the body's motion bound. */
  const widen = (
    collider: IXpbdFrameCollider,
    box: XpbdFramePairsBounds,
  ): XpbdFramePairsBounds => {
    const { min, max }: XpbdFramePairsBounds = box;
    const { center, velocity, angularVelocity }: IXpbdFrameBody =
      collider.body;
    const reach: number = Math.hypot(
      Math.max(Math.abs(min.x - center.x), Math.abs(max.x - center.x)),
      Math.max(Math.abs(min.y - center.y), Math.abs(max.y - center.y)),
      Math.max(Math.abs(min.z - center.z), Math.abs(max.z - center.z)),
    );
    const omega: number = Math.hypot(
      angularVelocity.x,
      angularVelocity.y,
      angularVelocity.z,
    );
    const speed: number =
      Math.hypot(velocity.x, velocity.y, velocity.z) +
      (omega === 0 ? 0 : omega * reach);
    const margin: number = 2 * speed * horizon;
    return {
      min: { x: min.x - margin, y: min.y - margin, z: min.z - margin },
      max: { x: max.x + margin, y: max.y + margin, z: max.z + margin },
    };
  };

  /** Collect every fat pair of distinct bodies from scratch. */
  const collect = (
    colliders: readonly IXpbdFrameCollider[],
    current: readonly XpbdFramePairsBounds[],
  ): void => {
    const proxies: Map<IXpbdFrameBody, { readonly dynamic: true }> = new Map();
    fat = colliders.map(
      (collider: IXpbdFrameCollider, index: number): XpbdFramePairsBounds =>
        widen(collider, current[index]!),
    );
    collected = readXpbdContactCandidates(
      colliders.map((collider: IXpbdFrameCollider) => {
        let body = proxies.get(collider.body);
        if (body === undefined)
          proxies.set(collider.body, (body = { dynamic: true }));
        return { body };
      }),
      fat,
    );
  };

  /** Widen the escaped colliders again and query only their pairs. */
  const refresh = (
    colliders: readonly IXpbdFrameCollider[],
    current: readonly XpbdFramePairsBounds[],
    escaped: readonly number[],
  ): void => {
    const n: number = colliders.length;
    const moved: Uint8Array = new Uint8Array(n);
    for (const e of escaped) {
      moved[e] = 1;
      fat[e] = widen(colliders[e]!, current[e]!);
    }
    const added: number[] = [];
    for (const e of escaped) {
      const p: XpbdFramePairsBounds = fat[e]!;
      const body: IXpbdFrameBody = colliders[e]!.body;
      for (let x: number = 0; x < n; ++x) {
        // A pair of two escaped colliders is queried once, from the first.
        if (x === e || (moved[x] === 1 && x < e)) continue;
        const q: XpbdFramePairsBounds = fat[x]!;
        if (
          body === colliders[x]!.body ||
          p.min.x > q.max.x ||
          q.min.x > p.max.x ||
          p.min.y > q.max.y ||
          q.min.y > p.max.y ||
          p.min.z > q.max.z ||
          q.min.z > p.max.z
        )
          continue;
        added.push(x < e ? x * n + e : e * n + x);
      }
    }
    added.sort((a: number, b: number): number => a - b);
    const merged: number[] = [];
    let k: number = 0;
    for (const code of collected) {
      const i: number = Math.floor(code / n);
      if (moved[i] === 1 || moved[code - i * n] === 1) continue;
      while (k < added.length && added[k]! < code) merged.push(added[k++]!);
      merged.push(code);
    }
    while (k < added.length) merged.push(added[k++]!);
    collected = merged;
  };

  return (
    colliders: readonly IXpbdFrameCollider[],
    current: readonly XpbdFramePairsBounds[],
  ): number[] => {
    const n: number = colliders.length;
    const known: boolean = fat.length === n;
    const escaped: number[] = [];
    for (let index: number = 0; index < n; ++index) {
      const box: XpbdFramePairsBounds = current[index]!;
      if (!known) continue;
      const { min, max }: XpbdFramePairsBounds = fat[index]!;
      const { min: low, max: high }: XpbdFramePairsBounds = box;
      if (
        low.x < min.x ||
        low.y < min.y ||
        low.z < min.z ||
        high.x > max.x ||
        high.y > max.y ||
        high.z > max.z
      )
        escaped.push(index);
    }
    if (!known) collect(colliders, current);
    else if (escaped.length !== 0) refresh(colliders, current, escaped);
    const pairs: number[] = [];
    for (const code of collected) {
      const i: number = Math.floor(code / n);
      const j: number = code - i * n;
      const p: XpbdFramePairsBounds = current[i]!;
      const q: XpbdFramePairsBounds = current[j]!;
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
