import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IOpenRig } from "./IOpenRig";
import type { IRigFinding } from "./IRigFinding";
import { layStated } from "./layStated";

const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

const made: IOpenRig = {
  type: "rig", id: "lamp", ends: [], materials: [{ id: "tin", friction: 0.3 }, { id: "glass" }],
  links: [{ id: "root", mass: null, solids: [] }, { id: "neck", mass: null, solids: [] }],
  joints: [{
    id: "neck", parent: "root", child: "neck", frame: still,
    motion: {
      type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
      x: { range: { least: -60, most: 60 }, rest: 0 }, y: { range: null, rest: 0 }, twist: { range: { least: 0, most: 0 }, rest: 0 },
    },
  }],
};

describe("What a declaration states for its rig", (): void => {
  test("replaces members of a coordinate and materials of the same name, and keeps the rest", (): void => {
    const report: IRigFinding[] = [];
    const rig = layStated(made, {
      coordinates: [{ coordinate: { of: "neck", axis: "y" }, range: { least: -30, most: 45 }, rest: 10 }],
      materials: [{ id: "tin", friction: 0.6 }, { id: "cork", friction: 0.8 }],
    }, report);
    assert.deepEqual(report, []);
    const { motion } = rig.joints![0]!;
    assert.ok(motion.type === "ball");
    assert.deepEqual(motion.y, { range: { least: -30, most: 45 }, rest: 10 });
    assert.deepEqual(motion.x, { range: { least: -60, most: 60 }, rest: 0 });
    assert.deepEqual(rig.materials, [{ id: "tin", friction: 0.6 }, { id: "glass" }, { id: "cork", friction: 0.8 }]);
    assert.equal(layStated(made, null, report), made);
  });

  test("keeps what a stated material leaves out of the made one, and lets a stated way to give take the place of the other", (): void => {
    const matter = { friction: 0.3, sliding: 0.2, scraping: -1, pairs: [{ with: "oak", friction: 0.5 }] };
    const even = { compliance: 0.0001, maximumCompression: 0.002 };
    const pressed = { area: 0.01, rows: [{ force: 40, depth: 0.01 }], greatest: 0.03 };
    const laid = (first: object, stated: object) => layStated(
      { ...made, materials: [{ id: "tin", ...first }] }, { materials: [{ id: "tin", ...stated }] }, [],
    ).materials;
    assert.deepEqual(laid({ ...matter, ...even }, { restitution: 0.4 }), [{ id: "tin", ...matter, ...even, restitution: 0.4 }]);
    assert.deepEqual(laid({ ...matter, pressed }, { sliding: 0.1 }), [{ id: "tin", ...matter, pressed, sliding: 0.1 }]);
    assert.deepEqual(laid({ ...matter, ...even }, { pressed }), [{ id: "tin", ...matter, pressed }]);
    assert.deepEqual(laid({ ...matter, pressed }, even), [{ id: "tin", ...matter, ...even }]);
    assert.deepEqual(laid(even, { compliance: 0.0002 }), [{ id: "tin", ...even, compliance: 0.0002 }]);
  });

  test("gives a site without a surface the face and the material of the solids there, and a point where there are none", (): void => {
    // A shoe 0.2 m wide and 0.4 m deep whose underside lies 1 m below the neck.
    const shod: IOpenRig = { ...made, links: [made.links[0]!, { id: "neck", mass: null, solids: [{
      kind: "box", id: "shoe", material: "rubber", halfExtents: { x: 0.1, y: 0.5, z: 0.2 },
      transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still.rotation },
    }] }] };
    const site = (id: string, link: string) => ({ id, on: { type: "link" as const, id: link, frame: { ...still, position: { x: 0, y: -1, z: 0 } } } });
    const { sites, ends } = layStated(shod, {
      sites: [site("pad", "neck"), site("spot", "root")], ends: [{ id: "reach", from: "root", site: "pad" }],
    }, []);
    const [pad, spot] = sites!;
    assert.ok(pad?.surface.type === "patch");
    assert.equal(pad.material, "rubber");
    assert.equal(pad.surface.outline.length, 4);
    for (const { x, z } of pad.surface.outline) assert.ok(nclose(Math.abs(x), 0.1, 0.001) && nclose(Math.abs(z), 0.2, 0.001));
    assert.deepEqual([spot!.surface, spot!.material], [{ type: "point" }, undefined]);
    assert.deepEqual(ends, [{ id: "reach", from: "root", site: "pad" }]);
  });

  test("takes a joint out of the made loose part when a stated one swings it", (): void => {
    const swings: IOpenRig = { ...made, loose: [{ type: "joints", id: "root#springs", joints: ["neck", "stem"] }] };
    const loose = (joints: readonly string[]) => layStated(swings, { loose: [{ type: "joints", id: "own", joints }] }, []).loose;
    assert.deepEqual(loose(["neck"]), [
      { type: "joints", id: "root#springs", joints: ["stem"] }, { type: "joints", id: "own", joints: ["neck"] },
    ]);
    assert.deepEqual(loose(["neck", "stem"]), [{ type: "joints", id: "own", joints: ["neck", "stem"] }]);
    assert.deepEqual(layStated(swings, {}, []).loose, swings.loose);
  });

  test("names a coordinate that is not there and a range beyond the measured one, and keeps to what was measured", (): void => {
    const report: IRigFinding[] = [];
    const rig = layStated(made, { coordinates: [
      { coordinate: { of: "shade" }, rest: 1 },
      { coordinate: { of: "neck" }, rest: 1 },
      { coordinate: { of: "neck", axis: "x" }, range: null },
      { coordinate: { of: "neck", axis: "x" }, range: { least: -20, most: 90 }, rest: 5 },
    ] }, report);
    assert.deepEqual(report.map(({ kind, segments, feasible }) => [kind, segments.slice(2), feasible]), [
      ["reference", [0, "coordinate"], { kind: "alternatives", values: ["neck"] }],
      ["reference", [1, "coordinate"], { kind: "alternatives", values: ["x", "y", "twist"] }],
      ["range", [2, "range"], undefined],
      ["range", [3, "range"], undefined],
    ]);
    const { motion } = rig.joints![0]!;
    assert.ok(motion.type === "ball");
    assert.deepEqual(motion.x, { range: { least: -20, most: 60 }, rest: 5 });
  });
});
