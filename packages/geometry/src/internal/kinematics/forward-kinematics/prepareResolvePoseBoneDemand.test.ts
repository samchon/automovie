import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareResolvePoseBoneDemand } from "./prepareResolvePoseBoneDemand";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

// hips(0,1) → spine(0,1) → head(2,0).
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("hips", null, 0, 1),
    link("spine", "hips", 0, 1),
    link("head", "spine", 2, 0),
  ],
};

const RIG = prepareSkeletonRig(BODY, undefined, undefined, indexSkeletonTopology(BODY));

describe("prepareResolvePoseBoneDemand", () => {
  test("composes only the demand under the pose root and lists it in row order", () => {
    const demand = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["head"]));
    const pose = {
      skeleton: BODY.id,
      joints: [],
      root: {
        translation: { x: 1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    assert.deepEqual(
      demand.resolve(pose).map(({ bone, worldPosition }) => [bone, worldPosition]),
      [["head", { x: 3, y: 2, z: 0 }]],
    );
    assert.deepEqual(demand.map(pose)[BONE_INDEX.head]!.worldPosition, {
      x: 3,
      y: 2,
      z: 0,
    });
  });

  test("keeps an outer read intact through a nested read from a root accessor", () => {
    const demand = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["head"]));
    const at = (x: number) => ({
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    let inner: number | undefined;
    const outer = demand.resolve({
      skeleton: BODY.id,
      joints: [],
      get root() {
        inner = demand.resolve({ skeleton: BODY.id, joints: [], root: at(-5) })[0]!
          .worldPosition.x;
        return at(4);
      },
    });
    assert.equal(inner, -3);
    assert.equal(outer[0]!.worldPosition.x, 6);
  });

  /**
   * Both methods share one prepared workspace, so every result must be its own
   * record, and a read nested in either method, or in another demand of the
   * same rig, must leave the outer read intact. The root stands at x, so the
   * head lies at x + 2.
   */
  test("keeps earlier results and nested reads across methods and demands apart", () => {
    const demand = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["head"]));
    const other = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["spine", "head"]));
    const at = (x: number) => ({
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    const pose = (x: number) => ({ skeleton: BODY.id, joints: [], root: at(x) });
    const head = (x: number) => ({ x: x + 2, y: 2, z: 0 });

    const first = demand.resolve(pose(1));
    const mapped = demand.map(pose(4));
    const last = demand.resolve(pose(7));
    assert.deepEqual(first[0]!.worldPosition, head(1), "an earlier list keeps its values");
    assert.deepEqual(mapped[BONE_INDEX.head]!.worldPosition, head(4), "an earlier map keeps its values");
    assert.deepEqual(last[0]!.worldPosition, head(7));

    const nested: number[] = [];
    const outerMap = demand.map({
      skeleton: BODY.id,
      joints: [],
      get root() {
        nested.push(demand.resolve(pose(-5))[0]!.worldPosition.x);
        return at(4);
      },
    });
    const outerList = demand.resolve({
      skeleton: BODY.id,
      get joints() {
        nested.push(demand.map(pose(2))[BONE_INDEX.head]!.worldPosition.x);
        return [];
      },
      root: at(1),
    });
    const outerOther = other.resolve({
      skeleton: BODY.id,
      joints: [],
      get root() {
        nested.push(demand.resolve(pose(-1))[0]!.worldPosition.x);
        return at(3);
      },
    });
    assert.deepEqual(nested, [-3, 4, 1], "each nested read answers its own pose");
    assert.deepEqual(outerMap[BONE_INDEX.head]!.worldPosition, head(4), "a map around a nested list");
    assert.deepEqual(outerList[0]!.worldPosition, head(1), "a list around a nested map");
    assert.deepEqual(
      outerOther.map(({ bone, worldPosition }) => [bone, worldPosition]),
      [["spine", { x: 3, y: 2, z: 0 }], ["head", head(3)]],
      "another demand around a nested read",
    );
    assert.deepEqual(demand.resolve(pose(0))[0]!.worldPosition, head(0), "the workspace returns after nesting");
  });
});
