import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import { modelSites } from "./modelSites";
import { modelTree } from "./modelTree";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const frame = { translation: { x: 0, y: 1, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } };

function read(contact: Omit<IAutoMovieAffordance, "id" | "frame" | "extent">, given: Partial<IModelSource> = {}): readonly IAutoMovieRigSite[] {
  const source = modelSource({ affordances: [{ id: "spot", frame, extent: null, ...contact }], ...given });
  return modelSites(source, modelTree(source));
}

describe("The sites of a model", (): void => {
  test("an opening looks along its way through from the middle of its height", (): void => {
    const [site] = read({ kind: "aperture", width: 0.8, height: 2 });
    assert.ok(site?.on.type === "link" && site.surface.type === "patch");
    assert.ok(nclose(site.on.frame.position.y, 2, 1e-12));
    const through = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(nclose(through.z, 1, 1e-12) && nclose(through.y, 0, 1e-12));
    for (const { x, z } of site.surface.outline) assert.deepEqual([Math.abs(x), Math.abs(z)], [0.4, 1]);
  });

  test("a round bar is a line of its length and leaves the turn about itself open", (): void => {
    const [site] = read({ kind: "bar", length: 1.2, radius: 0.02, symmetry: "round" });
    assert.deepEqual(site?.surface, {
      type: "line", closed: false, radius: 0.02, points: [{ x: -0.6, y: 0, z: 0 }, { x: 0.6, y: 0, z: 0 }],
    });
    assert.deepEqual(site.holds, { turnX: { type: "open" } });
  });

  test("a rim is a closed line whose corners lie at its radius", (): void => {
    const [site] = read({ kind: "wheel", radius: 0.19, aperture: 0.03 });
    assert.ok(site?.surface.type === "line" && site.surface.closed);
    assert.equal(site.surface.points.length, 24);
    for (const { x, z } of site.surface.points) assert.ok(nclose(Math.hypot(x, z), 0.19, 1e-12));
  });

  test("a joint without a surface is no site, and one with a surface is marked", (): void => {
    const joints: IModelSource["joints"] = [{
      id: "spot", kind: "knob", parent: null, rest: frame, parts: [],
      axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }];
    assert.deepEqual(read({ kind: "knob", travel: 90 }, { joints }), []);
    const [site] = read({ kind: "knob", travel: 90, radius: 0.03 }, { joints });
    assert.ok(site?.on.type === "link");
    assert.deepEqual([site.id, site.on.id], ["spot#contact", "spot"]);
    assert.ok(nclose(site.on.frame.position.y, 0, 1e-12));
  });

  test("a stated surface and what it holds come before all that follows from the kind", (): void => {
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
      assert.ok(nclose(site.on.frame.position.y, 1.5, 1e-12));
      const outward = AutoMovieGeometryQuaternion.rotateVector(site.on.frame.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(nclose(outward.z, 1, 1e-12) && nclose(outward.y, 0, 1e-12));
    }
    const [plain] = read({ kind: "surface", surfaceFrame });
    assert.deepEqual(plain?.on.type === "link" && plain.on.frame.position, frame.translation);
  });

  test("takes the material of the solid on which it lies and the load that it bears", (): void => {
    const [site] = read({ kind: "surface", width: 1, depth: 2, load: 900 }, {
      contacts: [{ id: "spot", part: "top", point: frame.translation, normal: { x: 0, y: 1, z: 0 } }],
      solids: { top: [{ kind: "sphere", id: "top", material: "stone", radius: 1, transform: { position: frame.translation, rotation: upright } }] },
    });
    assert.deepEqual([site?.material, site?.load], ["stone", 900]);
  });
});
