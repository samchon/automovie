import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelSites } from "./modelSites";
import { modelTree } from "./modelTree";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const frame = { translation: { x: 0, y: 1, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } };

function read(
  contact: Pick<IAutoMovieAffordance, "kind"> & Partial<IAutoMovieAffordance>, given: Partial<IModelSource> = {}, report: IRigFinding[] = [],
): readonly IAutoMovieRigSite[] {
  const source = modelSource({ affordances: [{ id: "spot", frame, extent: null, ...contact }], ...given });
  return modelSites(source, modelTree(source), report);
}

/** The contact lies on the upper face of a box of 0.6 by 0.5 by 0.4 m. */
const block: Partial<IModelSource> = {
  contacts: [{ id: "spot", part: "block", point: frame.translation, normal: { x: 0, y: 1, z: 0 } }],
  solids: { block: [{
    kind: "box", id: "block", material: "wood", halfExtents: { x: 0.3, y: 0.25, z: 0.2 },
    transform: { position: { x: 0, y: 0.75, z: 0 }, rotation: upright },
  }] },
};

describe("The sites of a model", (): void => {
  test("without a surface it is the face that its part has there, whatever it is for, and is named", (): void => {
    for (const kind of ["surface", "handle", "aperture", "seat", "hook"] as const) {
      const report: IRigFinding[] = [];
      const [site] = read({ kind, width: 9, depth: 9, height: 9, length: 9, radius: 9, symmetry: "round" }, block, report);
      assert.ok(site?.on.type === "link" && site.surface.type === "patch");
      assert.deepEqual([site.on.frame.position, site.holds, site.material], [frame.translation, undefined, "wood"]);
      const corners = site.surface.outline.map(({ x, z }) => [Math.sign(x), Math.sign(z)].join());
      assert.deepEqual(corners.sort(), ["-1,-1", "-1,1", "1,-1", "1,1"]);
      for (const { x, z } of site.surface.outline) assert.ok(nclose(Math.abs(x), 0.3, 0.001) && nclose(Math.abs(z), 0.2, 0.001));
      assert.deepEqual(report.map(({ kind: fault, severity, value }) => [fault, severity, value]), [["missing", "warning", "spot"]]);
    }
  });

  test("without a surface it is a point beside its part and where it lies on none", (): void => {
    const beside = { ...frame, translation: { x: 0, y: 1.1, z: 0 } };
    for (const [contact, given] of [[{ frame: beside }, block], [{}, {}]] as const) {
      const report: IRigFinding[] = [];
      assert.deepEqual(read({ kind: "surface", width: 1, depth: 2, ...contact }, given, report).map((site) => site.surface), [{ type: "point" }]);
      assert.deepEqual(report.map(({ value }) => value), ["spot"]);
    }
  });

  test("a stated outline is its surface and nothing is assumed", (): void => {
    const corners = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
    for (const stated of [{ outline: corners }, { extent: corners }]) {
      const report: IRigFinding[] = [];
      const [site] = read({ kind: "surface", ...stated }, block, report);
      assert.ok(site?.surface.type === "patch" && report.length === 0);
      assert.deepEqual(site.surface.outline.map(({ x, z }) => `${x},${z}`).sort(), ["0,0", "0,1", "1,0"]);
    }
  });

  test("a joint that states no surface is no site, and one that states it is marked", (): void => {
    const joints: IModelSource["joints"] = [{
      id: "spot", kind: "knob", parent: null, rest: frame, parts: [],
      axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }];
    assert.deepEqual(read({ kind: "knob", travel: 90 }, { joints }), []);
    const [site] = read({ kind: "knob", travel: 90, surface: { type: "point" } }, { joints });
    assert.ok(site?.on.type === "link");
    assert.deepEqual([site.id, site.on.id], ["spot#contact", "spot"]);
    assert.ok(nclose(site.on.frame.position.y, 0, 0.001));
  });

  test("a surface and what it holds are those that the contact states", (): void => {
    const surface = { type: "patch", outline: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }] } as const;
    for (const kind of ["aperture", "wheel", "knob"] as const) {
      const [site] = read({ kind, width: 0.8, height: 2, radius: 0.1, symmetry: "round", surface });
      assert.ok(site?.on.type === "link");
      assert.deepEqual([site.surface, site.holds, site.on.frame.position], [surface, undefined, frame.translation]);
    }
    const [site] = read({ kind: "bar", symmetry: "round", surface, holds: { turnY: { type: "open" } } });
    assert.deepEqual(site?.holds, { turnY: { type: "open" } });
  });

  test("a surface with a frame of its own turns and moves the site, and one without a surface does not", (): void => {
    const surface = { type: "point" } as const;
    // A quarter turn about +X lays the outward normal along +Z of the contact.
    const surfaceFrame = { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } };
    for (const kind of ["aperture", "surface"] as const) {
      const [site] = read({ kind, surface, surfaceFrame });
      assert.ok(site?.on.type === "link");
      assert.ok(nclose(site.on.frame.position.y, 1.5, 0.001));
      const outward = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(nclose(outward.z, 1, 0.001) && nclose(outward.y, 0, 0.001));
    }
    const [plain] = read({ kind: "surface", surfaceFrame });
    assert.deepEqual(plain?.on.type === "link" && plain.on.frame.position, frame.translation);
  });

  test("one that fits after half a turn turns about its length where it is gripped, and else about its normal", (): void => {
    const surface = { type: "point" } as const;
    // A quarter turn about +X lays the outward normal along +Z of the contact.
    const quarter = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const turnsOf = (contact: Parameters<typeof read>[0]) => read({ surface, symmetry: "half", ...contact })[0]!.turns;
    const span = { type: "line", points: [{ x: -0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }], closed: false, radius: 0 } as const;
    for (const kind of ["handle", "surface"] as const) {
      for (const gripped of [{ surface: span }, { aperture: 0.03 }, { grip: "power" }] as const)
        assert.deepEqual(turnsOf({ kind, ...gripped }), { about: { x: 1, y: 0, z: 0 }, count: 2 });
      assert.deepEqual(turnsOf({ kind }), { about: { x: 0, y: 1, z: 0 }, count: 2 });
    }
    assert.equal(turnsOf({ kind: "handle", symmetry: "round" }), undefined);
    const laid = turnsOf({ kind: "surface", surfaceFrame: { position: { x: 0, y: 0.2, z: 0 }, rotation: quarter } });
    assert.ok(laid !== undefined && nclose(laid.about.z, -1, 0.001) && nclose(laid.about.y, 0, 0.001));
    // Half a turn about the length brings the other side of a flat handle there, and not this one.
    assert.equal(turnsOf({ kind: "handle", aperture: 0.04, surfaceFrame: { position: { x: 0, y: 0.02, z: 0 }, rotation: upright } }), undefined);
  });

  test("takes the material of the solid on which it lies and the load that it bears", (): void => {
    const [site] = read({ kind: "surface", surface: { type: "point" }, load: 900 }, {
      contacts: [{ id: "spot", part: "top", point: frame.translation, normal: { x: 0, y: 1, z: 0 } }],
      solids: { top: [{ kind: "sphere", id: "top", material: "stone", radius: 1, transform: { position: frame.translation, rotation: upright } }] },
    });
    assert.deepEqual([site?.material, site?.load], ["stone", 900]);
  });
});
