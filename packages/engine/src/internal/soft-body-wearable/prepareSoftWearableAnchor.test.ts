import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftWearableActor } from "./ISoftWearableActor";
import { prepareSoftWearableAnchor } from "./prepareSoftWearableAnchor";

const identity = { x: 0, y: 0, z: 0, w: 1 };

/** An actor with only the head, at humanoid index 5. */
function headed(head: IAutoMovieResolvedBone): ISoftWearableActor {
  const records: (IAutoMovieResolvedBone | undefined)[] = [];
  records[5] = head;
  return { records, repeated: [] };
}

test("places a node anchor at the node's point plus its offset", () => {
  const read = prepareSoftWearableAnchor(
    {
      id: "latch",
      particle: 3,
      position: null,
      binding: { kind: "node", node: "door", offset: { x: 0.5, y: 0, z: 0.25 } },
    },
    1,
  );
  assert.deepEqual(
    read(
      {
        nodes: [
          undefined,
          {
            node: "door",
            worldPosition: { x: 1, y: 2, z: 3 },
            worldRotation: identity,
          },
        ],
        actors: [],
      },
      0,
    ),
    { particle: 3, position: { x: 1.5, y: 2, z: 3.25 } },
  );
});

test("refuses a frame without the anchor's node at its place", () => {
  const read = prepareSoftWearableAnchor(
    {
      id: "latch",
      particle: 3,
      position: null,
      binding: { kind: "node", node: "door", offset: { x: 0, y: 0, z: 0 } },
    },
    0,
  );
  assert.throws(() => read({ nodes: [], actors: [] }, 7), {
    message: 'wearable soft frame[7] is missing node "door"',
  });
});

test("turns a bone anchor's offset with the bone", () => {
  // A quarter turn about +y carries the local +x offset onto world -z.
  const half: number = Math.SQRT1_2;
  const read = prepareSoftWearableAnchor(
    {
      id: "brim",
      particle: 0,
      position: null,
      binding: {
        kind: "actor-bone",
        actor: "hero",
        bone: "head",
        offset: { x: 0.25, y: 0, z: 0 },
      },
    },
    0,
  );
  const resolved = read(
    {
      nodes: [],
      actors: [
        headed({
          bone: "head",
          localRotation: identity,
          worldPosition: { x: 0, y: 1.5, z: 0 },
          worldRotation: { x: 0, y: half, z: 0, w: half },
        }),
      ],
    },
    0,
  );
  assert.equal(resolved.particle, 0);
  assert.ok(nclose(resolved.position.x, 0, 1e-15));
  assert.ok(nclose(resolved.position.y, 1.5, 1e-15));
  assert.ok(nclose(resolved.position.z, -0.25, 1e-15));
});

test("refuses a frame without the anchor's actor, or the actor without its bone", () => {
  const read = prepareSoftWearableAnchor(
    {
      id: "brim",
      particle: 0,
      position: null,
      binding: {
        kind: "actor-bone",
        actor: "hero",
        bone: "neck",
        offset: { x: 0, y: 0, z: 0 },
      },
    },
    0,
  );
  assert.throws(() => read({ nodes: [], actors: [] }, 2), {
    message: 'wearable soft frame[2] is missing actor "hero"',
  });
  assert.throws(
    () =>
      read(
        {
          nodes: [],
          actors: [
            headed({
              bone: "head",
              localRotation: identity,
              worldPosition: { x: 0, y: 1.5, z: 0 },
              worldRotation: identity,
            }),
          ],
        },
        2,
      ),
    { message: 'wearable soft frame[2] is missing bone "neck"' },
  );
});
