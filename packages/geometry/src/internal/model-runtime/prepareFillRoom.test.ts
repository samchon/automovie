import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareFillRoom } from "./prepareFillRoom";

test("depths of one placed room share its lowest point, whichever way it stands", (): void => {
  const box = tessellateToMesh({ type: "box", width: 0.2, height: 0.4, depth: 0.2 });
  let reads: number = 0;
  const positions: number[] = new Proxy(Array.from(box.positions), {
    get: (target, key, receiver): unknown => {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const quarter: number = Math.SQRT1_2;
  for (const { rotation, size } of [
    { rotation: identity().rotation, size: 0.4 },
    // A quarter turn about z lays the box on its side.
    { rotation: { x: 0, y: 0, z: quarter, w: quarter }, size: 0.2 },
  ]) {
    const room = prepareFillRoom({
      geometry: { type: "mesh", mesh: { ...box, positions } },
      transform: { ...identity(), translation: { x: 3, y: 5, z: 7 }, rotation },
    });
    assert.ok(room);
    // The room keeps its own corners, so only the search for the lowest point reads the mesh again.
    reads = 0;
    const depths: readonly number[] = [0.25, 0.5, 0.75, 1].map((share) => share * size);
    for (const depth of [...depths, ...depths])
      assert.ok(nclose(room.shareAtDepth(depth), depth / size, 1e-12), `${depth} of ${size}`);
    // One search reads three coordinates of each index. A search for each depth would read four times as many.
    assert.equal(reads, 3 * box.indices!.length);
    assert.ok(nclose(room.shareAtDepth(0), 0, 1e-12) && nclose(room.shareAtDepth(2 * size), 1, 1e-12));
  }
});
