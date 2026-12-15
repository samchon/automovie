import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { preparePoseArticulationArchetype } from "./preparePoseArticulationArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const ROUNDING: number = 128 * Number.EPSILON;
/** A door hinge at (1, 0, 0) turning the leaf about its frame's +Y. */
const HINGE: IAutoMovieAffordance = {
  id: "hinge",
  kind: "hinge",
  frame: AutoMovieArchetypeFrame.upright({ x: 1, y: 0, z: 0 }),
  extent: null,
  travel: 120,
  parts: ["leaf"],
};
function part(id: string, x: number | null): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius: 0.1 } },
    material: null,
    attachedBone: null,
    transform: x === null ? null : AutoMovieArchetypeFrame.upright({ x, y: 0, z: 0 }),
  };
}
const LEAF: IAutoMovieModelPart = part("leaf", 2);
const FRAME: IAutoMovieModelPart = part("frame", 0);
const POSE = preparePoseArticulationArchetype("door", { parts: [LEAF, FRAME], affordances: [HINGE] });

test("turns each carried part about its articulation and leaves the others as they were", (): void => {
  const posed = requireArchetypeFixture(POSE(new Map([["hinge", 90]])));
  assert.equal(posed.travels.get("hinge"), 90);
  const [leaf, frame] = posed.parts;
  assert.ok(leaf?.transform);
  // The leaf 1 m along +X of the hinge swings to 1 m along -Z of it.
  const { x, y, z } = leaf.transform.translation;
  assert.ok(Math.hypot(x - 1, y, z + 1) <= ROUNDING);
  assert.equal(frame, FRAME);
});

test("turns a carried part without a transform from the model origin", (): void => {
  const posed = requireArchetypeFixture(preparePoseArticulationArchetype("door", { parts: [part("leaf", null)], affordances: [HINGE] })(
    new Map([["hinge", 90]]),
  ));
  const translation = posed.parts[0]?.transform?.translation;
  assert.ok(translation);
  // The origin 1 m along -X of the hinge swings to 1 m along +Z of it.
  assert.ok(Math.hypot(translation.x - 1, translation.y, translation.z - 1) <= ROUNDING);
});

test("poses at rest without travel, and projects the same frames as the full pose", (): void => {
  assert.deepEqual(requireArchetypeFixture(POSE(new Map())).parts[0]?.transform, LEAF.transform);
  const state = new Map([["hinge", 45]]);
  assert.deepEqual(requireArchetypeFixture(POSE.project(state)).frame("hinge"), requireArchetypeFixture(POSE(state)).affordances[0]?.frame);
});

// Work-count guard on the part index: a fresh model builds it once at
// construction, a reposed model on its first moved pose or projection, and
// neither again. Only a rest pose, which returns the rest parts, reads them.
test("indexes the rest parts once, eagerly when fresh and on first motion when reposed, across interleaved poses", (): void => {
  for (const reposed of [false, true]) {
    let partReads: number = 0;
    const pose = preparePoseArticulationArchetype(
      "door",
      {
        get parts(): IAutoMovieModelPart[] {
          ++partReads;
          return [LEAF, FRAME];
        },
        affordances: [HINGE],
      },
      reposed ? new Map([["hinge", 0]]) : undefined,
    );
    assert.equal(partReads, reposed ? 0 : 1);
    // The index read once, plus one read per rest pose of a reposed model.
    let restPoses: number = 0;
    const states: readonly number[] = [90, 0, 45, 120, 30, 90];
    for (const [k, degrees] of [...states, ...[...states].reverse()].entries()) {
      const state: ReadonlyMap<string, number> = degrees === 0 ? new Map() : new Map([["hinge", degrees]]);
      // The leaf 1 m along +X of the hinge turns about +Y.
      const radians: number = (degrees * Math.PI) / 180;
      if (k % 2 === 0) {
        if (reposed && degrees === 0) ++restPoses;
        const leaf = requireArchetypeFixture(pose(state)).parts[0]?.transform?.translation;
        assert.ok(leaf !== undefined);
        assert.ok(Math.hypot(leaf.x - 1 - Math.cos(radians), leaf.y, leaf.z + Math.sin(radians)) <= ROUNDING, `${degrees}`);
      } else {
        // A hinge turns about its own origin, which stays put.
        const hinge = requireArchetypeFixture(pose.project(state)).frame("hinge");
        assert.ok(hinge !== undefined && Math.hypot(hinge.translation.x - 1, hinge.translation.y, hinge.translation.z) <= ROUNDING);
      }
      assert.equal(partReads, 1 + restPoses, `${reposed} ${degrees}`);
    }
    assert.equal(restPoses, reposed ? 1 : 0);
  }
});
