import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanTongueMotion,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanTonguePosePrepare } from "./humanTonguePosePrepare";

function hang(child: string, parent: string, axis: IAutoMovieRigAxis): IAutoMovieRigJoint {
  return {
    id: child, parent, child,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [axis] },
  };
}

/** A head carrying a tongue root that slides forward and a tip that curls. */
const RIG: IAutoMovieRig = {
  type: "rig",
  id: "tongue-test",
  links: ["head", "tongueRoot", "tongueTip"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    hang("tongueRoot", "head", {
      id: "slideZ", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -0.004, most: 0.01 }, rest: 0,
    }),
    hang("tongueTip", "tongueRoot", {
      id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0,
    }),
  ],
};

function motion(
  field: IAutoMovieHumanTongueMotion["field"],
  direction: 1 | -1,
  joint: string,
  flexion: number,
  z?: number,
): IAutoMovieHumanTongueMotion {
  return {
    field,
    direction,
    joint,
    flexion,
    abduction: 0,
    twist: 0,
    ...(z === undefined ? {} : { translation: { x: 0, y: 0, z } }),
  };
}

const MOTIONS: IAutoMovieHumanTongueMotion[] = [
  motion("protrusion", 1, "tongueRoot", 0, 0.008),
  motion("protrusion", -1, "tongueRoot", 0, -0.003),
  motion("curl", 1, "tongueTip", 30),
  motion("curl", -1, "tongueTip", -20),
  motion("tipElevation", 1, "tongueTip", 25),
];

function find(values: readonly IAutoMovieRigPose.IValue[], of: string, axis: string): number {
  const found = values.find(({ coordinate }) => coordinate.of === of && coordinate.axis === axis);
  assert.ok(found, `${of}.${axis}`);
  return found.value;
}

test.each([16, 32])("Index tongue motion terms by the affected joint axis with %i links", (count) => {
  const links = Array.from({ length: count }, (_, i) => "link" + i);
  const rig: IAutoMovieRig = {
    ...RIG,
    links: ["head", ...links].map((id) => ({ id, mass: null, solids: [] })),
    joints: links.map((joint, i) => hang(joint, links[i - 1] ?? "head", {
      id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 },
      range: { least: -5, most: 5 }, rest: 0,
    })),
  };
  const reads: number[] = [];
  for (const sign of [1, -1, 1] as const) {
    let lookups = 0;
    const motions = links.map((joint, i) => ({
      ...motion("curl", sign, joint, sign * (i + 1)),
      get joint() {
        ++lookups;
        return joint;
      },
    })).reverse();
    const pose = humanTonguePosePrepare({ rig }, motions);
    assert.deepEqual(pose({}), []);
    assert.deepEqual(pose({ curl: -sign }), []);
    for (const gain of [1, 0.125, 1])
      assert.deepEqual(pose({ curl: gain * sign }), links.map((of, i) => ({
        coordinate: { of, axis: "flexion" },
        value: sign * Math.min(5, gain * (i + 1)),
      })));
    reads.push(lookups);
  }
  assert.deepEqual(reads, [count, count, count]);
});

describe("humanTonguePosePrepare", (): void => {
  const read = humanTonguePosePrepare({ rig: RIG }, MOTIONS);

  test("moves each link by the magnitude of a field value times the motions of its sign", (): void => {
    assert.ok(nclose(find(read({ protrusion: 0.5 }), "tongueRoot", "slideZ"), 0.004, 1e-15));
    assert.ok(nclose(find(read({ protrusion: -0.5 }), "tongueRoot", "slideZ"), -0.0015, 1e-15));
    assert.ok(nclose(find(read({ curl: 0.5 }), "tongueTip", "flexion"), 15, 1e-12));
    assert.ok(nclose(find(read({ curl: -0.5 }), "tongueTip", "flexion"), -10, 1e-12));
  });

  test("adds the fields on an axis and clamps the sum to its range", (): void => {
    // 0.5 * 30 + 0.4 * 25 = 25.
    assert.ok(nclose(find(read({ curl: 0.5, tipElevation: 0.4 }), "tongueTip", "flexion"), 25, 1e-12));
    // 30 + 25 = 55 holds at 45; a full protrusion's 0.008 is inside 0.01.
    assert.ok(nclose(find(read({ curl: 1, tipElevation: 1 }), "tongueTip", "flexion"), 45, 1e-12));
  });

  test("lists no axis for a resting tongue or a field without motions", (): void => {
    assert.deepEqual(read({}), []);
    assert.deepEqual(read({ width: 1, tipElevation: -1 }), []);
  });
});
