import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieResolvedRig, IAutoMovieRigCoupling, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelTree } from "./IModelTree";
import { admitMade } from "./admitMade";
import { coupledJoints } from "./coupledJoints";
import { modelCouplings } from "./modelCouplings";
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
function sweep(
  tree: IModelTree, values: Readonly<Record<string, number>>, couplings: readonly IAutoMovieRigCoupling[] = [],
): (id: string) => readonly number[] {
  const admitted = admitMade({
    type: "rig", id: "tree", joints: tree.joints, couplings,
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
      [position.x, position.y, position.z].forEach((value, axis) => assert.ok(nclose(value, place[axis]!, 0.001)));
      place.forEach((value, axis) => assert.ok(nclose(read(id)[axis]!, value, 0.001)));
    }
  });

  test("a plate on a joint that follows its arm at -1 keeps its attitude, and one on the arm turns with it", (): void => {
    const turn: IAutoMovieModelProducts.IAxis = { channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: null };
    const press: IAutoMovieModelProducts.IAxis = { channel: "travel", direction: { x: 0, y: -1, z: 0 }, unit: "m", range: [0, 0.05] };
    const arm = joint("arm", "crank", null, at(0, 1, { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }), turn);
    const source = modelSource({
      joints: [arm, joint("spindle", "crank", "arm", at(0.2, 0), turn), joint("plate", "pedal", "spindle", at(0, 0), press)],
      affordances: [{ id: "spindle", kind: "crank", frame: at(0, 0), extent: null, follows: { type: "ratio", id: "arm", ratio: -1 } }],
    });
    const tree = modelTree(source, coupledJoints(source));
    assert.deepEqual([...tree.frames.keys()], ["root", "arm", "spindle", "plate"]);
    const couplings = modelCouplings(source, tree, []);
    // The coupling states exactly the turn that is given here.
    const [row] = couplings;
    assert.ok(row?.type === "sum" && couplings.length === 1);
    assert.equal(row.terms.reduce((sum, term) => sum + term.factor * (term.coordinate.of === "arm" ? 70 : -70), 0), 0);
    const rest = sweep(tree, {}, couplings)("plate");
    const turned = sweep(tree, { arm: 70, spindle: -70 }, couplings)("plate");
    for (const index of [3, 4, 5, 6]) assert.ok(nclose(turned[index]!, rest[index]!, 0.001));
    assert.ok(Math.hypot(turned[0]! - rest[0]!, turned[1]! - rest[1]!, turned[2]! - rest[2]!) > 0.1);
    // The kinds of the joints add nothing: without the joint between, the plate rides the arm.
    const bare = modelTree({ entity: null, joints: [arm, joint("plate", "pedal", "arm", at(0.2, 0), press)] });
    assert.deepEqual([...bare.frames.keys()], ["root", "arm", "plate"]);
    const { rotation } = AutoMovieGeometryRigidTransform.prepareRelative(bare.frames.get("arm")!)(bare.frames.get("plate")!);
    assert.ok(nclose(Math.abs(rotation.w), 1, 0.001));
    const [before, after] = [sweep(bare, {})("plate"), sweep(bare, { arm: 70 })("plate")];
    const cosine: number = [3, 4, 5, 6].reduce((sum, index) => sum + before[index]! * after[index]!, 0);
    assert.ok(nclose(Math.abs(cosine), Math.cos((35 * Math.PI) / 180), 0.001));
  });
});
