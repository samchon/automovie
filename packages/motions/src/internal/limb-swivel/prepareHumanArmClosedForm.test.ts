import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieChainBone,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanArmClosedFormLimb } from "./IHumanArmClosedFormLimb";
import type { IHumanArmClosedFormPose } from "./IHumanArmClosedFormPose";
import { prepareHumanArmClosedForm } from "./prepareHumanArmClosedForm";

/**
 * A hanging arm of two 0.3 m bones along -y, hinged about x, its root at the
 * origin; the root's clinical basis flexes about x, abducts about z and
 * twists about y.
 */
const ROOT: IAutoMovieChainBone = {
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: { x: 0, y: 0, z: 0, w: 1 },
};

function limb(twist: { min: number; max: number } | null): IHumanArmClosedFormLimb {
  return {
    chain: {
      midOffset: { x: 0, y: -0.3, z: 0 },
      midRest: { x: 0, y: 0, z: 0, w: 1 },
      endOffset: { x: 0, y: -0.3, z: 0 },
      hinge: { x: 1, y: 0, z: 0 },
    },
    root: {
      basis: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
      },
      constraint:
        twist === null ? null : { flexion: null, abduction: null, twist },
    },
  };
}

/** The posed chain's mid joint and end, world metres, from the root. */
function placed(pose: IHumanArmClosedFormPose, of: IHumanArmClosedFormLimb): {
  mid: IAutoMovieVector3;
  end: IAutoMovieVector3;
} {
  const mid: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    pose.upper,
    of.chain.midOffset,
  );
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    mid,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(pose.upper, pose.lower),
      of.chain.endOffset,
    ),
  );
  return { mid, end };
}

const TARGET: IAutoMovieVector3 = { x: 0.1, y: -0.4, z: 0.2 };

describe("prepareHumanArmClosedForm", () => {
  test("lands the end on the target at every swivel, turning only the mid joint about the line", () => {
    const of: IHumanArmClosedFormLimb = limb(null);
    const at = prepareHumanArmClosedForm(of)(ROOT);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(TARGET);
    const along: number[] = [];
    for (const branch of [0, 1])
      for (const swivel of [-150, -40, 0, 75, 180]) {
        const pose: IHumanArmClosedFormPose = at.pose(TARGET, branch, swivel)!;
        assert.equal(pose.shortfall, 0);
        const { mid, end } = placed(pose, of);
        assert.ok(AutoMovieEngineVector3.distance(end, TARGET) < 1e-12);
        along.push(AutoMovieEngineVector3.dot(mid, line));
      }
    // The mid joint stays on one circle about the root-to-target line.
    for (const value of along) assert.ok(Math.abs(value - along[0]!) < 1e-12);
  });

  test("admits every swivel of a free root and keys the desired one", () => {
    const at = prepareHumanArmClosedForm(limb(null))(ROOT);
    assert.equal(at.admissible(TARGET, 0), "all");
    assert.equal(at.key(TARGET, 0, 37)!.swivel, 37);
  });

  test("keys the admissible swivel nearest the desired one under the root's range", () => {
    const of: IHumanArmClosedFormLimb = limb({ min: -20, max: 20 });
    const at = prepareHumanArmClosedForm(of)(ROOT);
    const arcs = at.admissible(TARGET, 0);
    assert.ok(arcs !== "all" && arcs.length > 0);
    const admitted = arcs as IAutoMovieSwivelArcs.IArc[];
    const refused = AutoMovieEngineKinematics.prepareBoxExcludedSwivels(of.root)(
      (swivel: number) => at.pose(TARGET, 0, swivel)!.upper,
    );
    for (const { from, to } of admitted) {
      const middle: number = (from + to) / 2;
      // Inside an arc the desired swivel is kept, and the range refuses it not.
      assert.equal(at.key(TARGET, 0, middle)!.swivel, middle);
      assert.ok(!refused(middle, middle));
      // Just past an end the range refuses it, and the key takes that end.
      assert.ok(refused(to + 1, to + 1));
      assert.equal(at.key(TARGET, 0, to + 1)!.swivel, to);
    }
  });

  test("prepares the chain and the root's range once for every frame and target", () => {
    const of: IHumanArmClosedFormLimb = limb({ min: -20, max: 20 });
    let reads: number = 0;
    const counted: IHumanArmClosedFormLimb = {
      get chain() {
        ++reads;
        return of.chain;
      },
      get root() {
        ++reads;
        return of.root;
      },
      hinge: undefined,
    };
    const prepared = prepareHumanArmClosedForm(counted);
    const before: number = reads;
    for (const y of [0, 0.01, 0.02]) {
      const at = prepared({ ...ROOT, worldPosition: { x: 0, y, z: 0 } });
      at.key(TARGET, 0, 10);
      at.pose(TARGET, 1, 30);
      at.admissible(TARGET, 0);
    }
    assert.equal(reads, before);
  });
});
