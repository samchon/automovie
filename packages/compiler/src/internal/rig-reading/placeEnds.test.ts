import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IOpenRig } from "./IOpenRig";
import { placeEnds } from "./placeEnds";

const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** An arm of 2 m along X, 1 m above the root, that turns about Z and rests at some angle. */
function arm(rest: number, end: Partial<IOpenRig["ends"][number]> = {}): IOpenRig {
  return {
    type: "rig", id: "arm", links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
    joints: [{
      id: "arm", parent: "post", child: "arm", frame: { ...still, position: { x: 0, y: 1, z: 0 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest }] },
    }],
    sites: [{ id: "tip", on: { type: "link", id: "arm", frame: { ...still, position: { x: 2, y: 0, z: 0 } } }, surface: { type: "point" } }],
    ends: [{ id: "reach", from: "post", site: "tip", ...end }],
  };
}

describe("The place of an end at rest", (): void => {
  test("is where the rest values put its site", (): void => {
    for (const degrees of [0, 30, 90]) {
      const result = placeEnds(arm(degrees));
      assert.ok(result.success);
      const { position, rotation } = result.value.ends![0]!.rest;
      const angle: number = degrees * Math.PI / 180;
      assert.ok(nclose(position.x, 2 * Math.cos(angle), 1e-9) && nclose(position.y, 1 + 2 * Math.sin(angle), 1e-9));
      assert.ok(nclose(Math.abs(rotation.z), Math.sin(angle / 2), 1e-9));
    }
  });

  test("is kept where it is stated", (): void => {
    const rest = { ...still, position: { x: 1, y: 2, z: 3 } };
    const result = placeEnds(arm(30, { rest }));
    assert.ok(result.success);
    assert.deepEqual(result.value.ends![0]!.rest, rest);
  });

  test("names the part that is not there and leaves the end out", (): void => {
    for (const [end, member] of [[{ from: "mast" }, "from"], [{ site: "hook" }, "site"]] as const) {
      const result = placeEnds(arm(0, end));
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => [error.kind, error.segments]), [["reference", ["entity", "rig", "ends", 0, member]]]);
      assert.deepEqual(result.value.ends, []);
    }
  });

  test("is that of joints at 0 where a fault of the rig keeps it from its rest values, and says so", (): void => {
    const faulty: IOpenRig = { ...arm(30), couplings: [{ type: "sum", id: "belt", terms: [{ coordinate: { of: "wheel" }, factor: 1 }], range: { least: 0, most: 0 } }] };
    const result = placeEnds(faulty);
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ kind, value }) => [kind, value]), [["missing", "reach"]]);
    assert.deepEqual(result.value.ends![0]!.rest.position, { x: 2, y: 1, z: 0 });
  });
});
