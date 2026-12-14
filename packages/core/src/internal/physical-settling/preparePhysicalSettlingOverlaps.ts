import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";
import type { IPhysicalSettlingBox } from "./IPhysicalSettlingBox";

/**
 * Prepare the reader of a scene's overlapping box pairs, touching included,
 * each as its two indices with the lesser first.
 *
 * The pairs come from one sort-and-sweep (`prepareSweepAndPrune`), kept from
 * one read to the next while the scene keeps its size, so a scene whose boxes
 * move little re-sorts by insertion in about linear time instead of sorting
 * afresh, as Bullet keeps its endpoint order between frames and restores it
 * by insertion (`btAxisSweep3Internal::updateHandle` and `sortMinDown`,
 * `src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h:708-800`,
 * bullet3 d3afe76, zlib). A scene of another size starts a new sweep. Every read lists exactly
 * the pairs whose boxes overlap on all three axes, whatever order the sweep
 * holds, so its callers, which join islands by least index and wake whole
 * reachable sets, read the same result as a fresh sort.
 *
 * Per read: six coordinates a box and one sweep. Preparation: nothing.
 *
 * @returns The reader of one scene's overlapping pairs.
 */
export function preparePhysicalSettlingOverlaps(): (
  scene: readonly IPhysicalSettlingBox[],
) => [number, number][] {
  let count: number = -1;
  let sweep: ReturnType<typeof prepareSweepAndPrune> | undefined;
  let bounds: Float64Array = new Float64Array(0);
  return (scene: readonly IPhysicalSettlingBox[]): [number, number][] => {
    if (scene.length !== count) {
      count = scene.length;
      sweep = prepareSweepAndPrune(count);
      bounds = new Float64Array(count * 6);
    }
    for (const [index, { box }] of scene.entries()) {
      const { min, max } = box;
      const at: number = index * 6;
      bounds[at] = min.x;
      bounds[at + 1] = min.y;
      bounds[at + 2] = min.z;
      bounds[at + 3] = max.x;
      bounds[at + 4] = max.y;
      bounds[at + 5] = max.z;
    }
    const pairs: [number, number][] = [];
    sweep!(bounds, (one: number, other: number): void => {
      pairs.push([one, other]);
    });
    return pairs;
  };
}
