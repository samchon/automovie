import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieResolvedRig, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelTree } from "./IModelTree";
import { admitMade } from "./admitMade";
import { modelTree } from "./modelTree";

const quarter = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

function at(x: number, y: number, rotation: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 }): IAutoMovieTransform {
  return { translation: { x, y, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function joint(
  id: string, kind: IAutoMovieModelProducts.IJoint["kind"], parent: string | null, rest: IAutoMovieTransform,
  axis: IAutoMovieModelProducts.IAxis = { channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] },
): IAutoMovieModelProducts.IJoint {
  return { id, kind, parent, rest, parts: [], axes: [axis] };
}

/** Frames of the links by id at the given values, every other coordinate at rest. */
function sweep(tree: IModelTree, values: Readonly<Record<string, number>>): (id: string) => readonly number[] {
  const admitted = admitMade({
    type: "rig", id: "tree", joints: tree.joints, couplings: tree.couplings,
    links: [...tree.frames.keys()].map((id) => ({ id, mass: null, solids: [] })),
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const rig: IAutoMovieResolvedRig = admitted.value;
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {}, pose: {
      body: 0, root: tree.frames.get(tree.root)!, velocity: null, rates: null,
      values: Float64Array.from(rig.coordinates, (one) => values[one.of] ?? one.rest),
    },
  });
  if (!swept.success) assert.fail(JSON.stringify(swept.errors));
  return (id) => {
    const index: number = rig.links.findIndex((link) => link.id === id);
    return [...swept.value.frames.slice(7 * index, 7 * index + 7)];
  };
}

describe("The links of a model", (): void => {
  test("stand at rest where its joints do, below a turned and shifted root", (): void => {
    const tree = modelTree({
      joints: [joint("mast", "hinge", null, at(1, 2, quarter)), joint("boom", "slider", "mast", at(3, 0))],
      entity: {
        id: "crane", profile: null, bodies: [], sites: [], slots: [], effectors: [],
        rig: { id: "crane", bones: [
          { bone: "base", parent: null, rest: at(5, 0, quarter), joint: { type: "fixed" } },
        ] },
      },
    });
    assert.deepEqual([...tree.frames.keys()], ["base", "mast", "boom"]);
    // The mast is turned by a quarter, so 3 m along its X are 3 m up.
    const expected = { mast: [1, 2, 0], boom: [1, 5, 0] };
    const read = sweep(tree, {});
    for (const [id, place] of Object.entries(expected)) {
      const { position } = tree.frames.get(id)!;
      [position.x, position.y, position.z].forEach((value, axis) => assert.ok(nclose(value, place[axis]!, 1e-12)));
      place.forEach((value, axis) => assert.ok(nclose(read(id)[axis]!, value, 1e-9)));
    }
  });

  test("a plate that is pressed on a turning arm keeps its attitude", (): void => {
    const tree = modelTree({ entity: null, joints: [
      joint("arm", "crank", null, at(0, 1, { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }), {
        channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: null,
      }),
      joint("plate", "pedal", "arm", at(0.2, 0), { channel: "travel", direction: { x: 0, y: -1, z: 0 }, unit: "m", range: [0, 0.05] }),
    ] });
    assert.deepEqual([...tree.frames.keys()], ["root", "arm", "plate#level", "plate"]);
    const rest = sweep(tree, {});
    const turned = sweep(tree, { arm: 70, "plate#level": -70 });
    const [before, after] = [rest("plate"), turned("plate")];
    for (const index of [3, 4, 5, 6]) assert.ok(nclose(after[index]!, before[index]!, 1e-9));
    assert.ok(Math.hypot(after[0]! - before[0]!, after[1]! - before[1]!, after[2]! - before[2]!) > 0.1);
    // The coupling states exactly that turn.
    const [row] = tree.couplings;
    assert.ok(row?.type === "sum");
    assert.equal(row.terms.reduce((sum, term) => sum + term.factor * (term.coordinate.of === "arm" ? 70 : -70), 0), 0);
    assert.deepEqual(row.range, { least: 0, most: 0 });
    const { position } = AutoMovieGeometryRigidTransform.prepareRelative(tree.frames.get("arm")!)(tree.frames.get("plate")!);
    assert.ok(nclose(position.x, 0.2, 1e-12));
  });
});
