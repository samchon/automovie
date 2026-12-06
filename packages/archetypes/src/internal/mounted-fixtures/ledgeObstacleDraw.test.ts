import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ledgeObstacleDraw } from "./ledgeObstacleDraw";
import type { ObstacleDrawLedgeContact } from "./ObstacleDrawLedgeContact";

function draw(height: number, length: number, depth: number, centre: number): Map<string, IAutoMovieAffordance> {
  const written = new Map<string, IAutoMovieAffordance>();
  ledgeObstacleDraw(
    { affordance: (contact: IAutoMovieAffordance & { id: ObstacleDrawLedgeContact }): void => void written.set(contact.id, contact) },
    height,
    length,
    depth,
    centre,
  );
  return written;
}

test("lays the top over the block's whole length and depth at its height", (): void => {
  const top = draw(0.2, 2.6, 0.23, 0.115).get("top");
  assert.ok(top);
  assert.deepEqual(top.frame.translation, { x: 0, y: 0.2, z: 0.115 });
  assert.equal(top.width, 2.6);
  assert.equal(top.depth, 0.23);
});

test("runs the ledge along the block's front top edge, its length the block's, facing up", (): void => {
  const edge = draw(0.2, 2.6, 0.23, 0.115).get("edge");
  assert.ok(edge);
  assert.equal(edge.kind, "ledge");
  assert.equal(edge.length, 2.6);
  const at = edge.frame.translation;
  assert.ok(at.x === 0 && at.y === 0.2 && Math.abs(at.z - 0.23) <= 1e-15, JSON.stringify(at));
  const up = AutoMovieEngineQuaternion.rotateVector(edge.frame.rotation, { x: 0, y: 1, z: 0 });
  const along = AutoMovieEngineQuaternion.rotateVector(edge.frame.rotation, { x: 1, y: 0, z: 0 });
  assert.ok(Math.hypot(up.x, up.y - 1, up.z) <= 1e-12 && Math.hypot(along.x - 1, along.y, along.z) <= 1e-12);
});
