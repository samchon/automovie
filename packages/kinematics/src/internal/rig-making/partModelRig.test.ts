import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { partModelRig } from "./partModelRig";

const CUBE: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

const tankAssembly = (density: number): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "vessel",
  uses: { vessel: { part: CUBE } },
  joins: {},
  rig: {
    channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
  },
  outputs: [
    {
      channel: "level",
      factor: 1,
      to: { type: "fill", part: "vessel", share: 0.5, density },
    },
  ],
});

describe("partModelRig", (): void => {
  test("a weightless collider stays on its weighed link and unknown mass stays unknown", () => {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "covered",
      root: { part: {
        type: "assembly", base: "body",
        uses: {
          body: { part: CUBE },
          cover: { part: { ...CUBE, element: { ...CUBE.element, weight: { type: "allocated", density: 0 } } } },
        },
        joins: { joint: {
          type: "fixed", from: { use: "body", name: "top" }, to: { use: "cover", name: "base" },
        } },
      } },
    });
    assert.ok(compiled.success, JSON.stringify(compiled));
    const { unknownMass, ...legacy } = compiled.value;
    assert.deepEqual(unknownMass, []);
    assert.ok(legacy.unweighed.includes("cover:cover"));
    const made = partModelRig(compiled.value);
    assert.ok(made.success, JSON.stringify(made));
    assert.equal(made.value.links[0]!.mass?.mass, 1);
    assert.equal(made.value.links[0]!.solids.length, 2);
    for (const input of [legacy, { ...legacy, unknownMass: legacy.unweighed }]) {
      const unknown = partModelRig(input);
      assert.ok(unknown.success, JSON.stringify(unknown));
      assert.equal(unknown.value.links[0]!.mass, null);
      assert.deepEqual(unknown.value.links[0]!.solids, made.value.links[0]!.solids);
    }
  });

  test("keeps the public name of a joint even when the rig names it otherwise", () => {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "door",
      root: { part: {
        type: "assembly", base: "post",
        uses: { post: { part: CUBE }, leaf: { part: CUBE } },
        joins: { pin: {
          type: "hinge", from: { use: "post", name: "top" }, to: { use: "leaf", name: "base" }, range: [0, 90],
        } },
        controls: { swing: { joint: "pin" } },
      } },
    });
    assert.ok(compiled.success);
    const made = partModelRig(compiled.value);
    assert.ok(made.success);
    const { target, axisId } = compiled.value.controls.swing!;
    assert.notEqual(target, "swing");
    assert.ok(made.value.joints?.some(({ id }) => id === target));
    assert.equal(made.value.controls?.swing?.target, target);
    assert.equal(made.value.controls?.swing?.axisId, axisId);
  });

  test("includes measured fills in link contents, rest mass and centre of mass, and responds to density edits", (): void => {
    const compiled1000 = AutoMovieGeometryModel.assemblePart({
      id: "water-tank",
      root: { part: tankAssembly(1000) },
    });
    assert.ok(compiled1000.success && compiled1000.value !== null);
    const rig1000 = AutoMovieKinematicsRigMaking.partModel(compiled1000.value);
    assert.ok(rig1000.success, JSON.stringify(rig1000.success ? [] : rig1000.errors));
    const link1000 = rig1000.value.links[0]!;
    assert.ok(link1000.contents !== undefined && link1000.contents.length === 1);
    const halfRow = link1000.contents[0]!.rows.find(({ share }) => share === 0.5);
    assert.ok(halfRow !== undefined);
    // 0.2 m cube volume = 0.008 m³; half fill at 1000 kg/m³ = 4 kg at y = -0.05 m.
    assert.ok(nclose(halfRow.mass.mass, 4, 1e-12), `fill row mass ${halfRow.mass.mass}`);
    assert.ok(link1000.mass !== null);
    // Dry mass 1 kg at y = 0 plus 4 kg fill at y = -0.05 => total 5 kg at y = -0.04 m.
    assert.ok(nclose(link1000.mass.mass, 5, 1e-12), `total mass ${link1000.mass.mass}`);
    assert.ok(nclose(link1000.mass.centre.y, -0.04, 1e-12), `COM y ${link1000.mass.centre.y}`);

    // Passing pre-measured fills produces identical rig without recomputing fills.
    const measured = AutoMovieGeometryModel.measurePartFills(compiled1000.value);
    assert.ok(measured.success && measured.value !== null);
    const withPrecomputed = partModelRig(compiled1000.value, { fills: measured.value });
    assert.ok(withPrecomputed.success);
    assert.deepEqual(withPrecomputed.value.links[0]!.mass, link1000.mass);
    assert.deepEqual(withPrecomputed.value.links[0]!.contents, link1000.contents);

    // Editing density from 1000 to 500 kg/m³ halves fill mass to 2 kg (total 3 kg, COM y = -1/30 m).
    const compiled500 = AutoMovieGeometryModel.assemblePart({
      id: "water-tank",
      root: { part: tankAssembly(500) },
    });
    assert.ok(compiled500.success && compiled500.value !== null);
    const rig500 = partModelRig(compiled500.value);
    assert.ok(rig500.success);
    const link500 = rig500.value.links[0]!;
    assert.ok(link500.mass !== null);
    assert.ok(nclose(link500.mass.mass, 3, 1e-12), `edited total mass ${link500.mass.mass}`);
    assert.ok(nclose(link500.mass.centre.y, -0.1 / 3, 1e-12), `edited COM y ${link500.mass.centre.y}`);
  });

  test("propagates invalid fill density once as a range error", (): void => {
    const compiledBad = AutoMovieGeometryModel.assemblePart({
      id: "bad-tank",
      root: { part: tankAssembly(-1) },
    });
    assert.ok(compiledBad.success && compiledBad.value !== null);
    const made = partModelRig(compiledBad.value);
    assert.equal(made.success, false);
    const rangeErrors = made.errors.filter((e) => e.kind === "range");
    assert.equal(rangeErrors.length, 1, JSON.stringify(made.errors));
  });

  test("forwards compiled lines and beams without double-counting lines between modelCords and partCords", (): void => {
    const farBlock: IAutoMoviePartLeaf = {
      ...CUBE,
      ports: {
        ...CUBE.ports,
        far: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const pulley: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "postA",
      uses: { postA: { part: farBlock }, postB: { part: CUBE } },
      joins: {
        slide: {
          type: "slide",
          from: { use: "postA", name: "far" },
          to: { use: "postB", name: "base" },
          range: [0, 0.4],
          home: 0,
        },
      },
      lines: {
        cord: {
          from: { at: { use: "postA", name: "top" } },
          to: { at: { use: "postB", name: "top" } },
          radius: 0.005,
          color: "#333333",
          roughness: 0.7,
        },
      },
    };
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "pulley",
      root: { part: pulley },
    });
    assert.ok(compiled.success && compiled.value !== null);
    assert.equal(compiled.value.model.spans.length, 1);
    const made = partModelRig(compiled.value);
    assert.ok(made.success, JSON.stringify(made.success ? [] : made.errors));
    // A line without matter/length is not double-counted as a loose cord; it emits one line loss warning.
    const looseCords = (made.value.loose ?? []).filter((one) => one.type === "cord");
    assert.equal(looseCords.length, 0);
    assert.ok((made.warnings ?? []).some((w) => w.reason.includes("line") || w.reason.includes("cord")));
  });
});
