import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../garment-cut/cutGarment";
import { levelGarment } from "./levelGarment";
import { placeGarment } from "./placeGarment";
import { wearGarment } from "./wearGarment";

const WIDTH: number = 0.3;
const HEIGHT: number = 0.2;

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};

/** A tube of two panels, its waist along `Y = 0`. */
const declaration: IAutoMovieGarmentDeclaration = {
  name: "tube",
  density: fabric.density,
  spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "waist", from: { x: WIDTH / 2, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -WIDTH / 2, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -WIDTH / 2, y: -HEIGHT }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: WIDTH / 2, y: -HEIGHT }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
  holds: [{ opening: "waist" }],
};

function cut(input: IAutoMovieGarmentDeclaration = declaration): IAutoMovieGarmentCut {
  const result = cutGarment(input);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/** A closed upright prism of the given radius around the garment. */
function post(radius: number, sides: number = 12): IAutoMovieGarmentSupport["wearer"] {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < sides; ++i) {
    const angle: number = 2 * Math.PI * i / sides;
    const [x, z] = [radius * Math.cos(angle), -radius * Math.sin(angle)];
    positions.push(x, 0.7, z, x, 1.2, z);
    const a: number = 2 * i;
    const b: number = 2 * ((i + 1) % sides);
    indices.push(a, b, b + 1, a, b + 1, a + 1);
    indices.push(2 * sides, b, a, 2 * sides + 1, a + 1, b + 1);
  }
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  return { positions, indices, joints: {} };
}

const support: IAutoMovieGarmentSupport = {
  wearer: post(0.06), at: { x: 0, y: 1, z: 0 }, fabric, clearance: 0.002, stretch: 0.05,
};

describe("wearGarment", () => {
  it("stands each piece at its place and joins both sides midway", () => {
    const { topology, placements } = cut();
    const positions = placeGarment(topology!, placements, support.at);
    for (const [i, { x, y }] of topology!.flat.entries()) {
      const front: boolean = topology!.panels[i] === "front";
      const side: boolean = Math.abs(x) === WIDTH / 2;
      const p = positions.subarray(3 * topology!.particles[i]!, 3 * topology!.particles[i]! + 3);
      assert.ok(nclose(p[0]!, front ? x : -x, 1e-15));
      assert.ok(nclose(p[1]!, 1 + y, 1e-15));
      assert.ok(nclose(p[2]!, side ? 0 : front ? 0.2 : -0.2, 1e-15));
    }
  });

  it("holds a rim at its level and a band at its depth below", () => {
    const sewn = cut();
    const rim = levelGarment(sewn, sewn.topology!, 1);
    const waist = sewn.topology!.rims.find(({ names }) => names.includes("waist"))!;
    assert.deepEqual(rim.map(({ particle }) => particle).sort(), [...waist.particles].sort());
    assert.ok(rim.every(({ height }) => height === 1));
    const band = levelGarment(
      { ...sewn, holds: [{ opening: "waist", depth: HEIGHT }] }, sewn.topology!, 1);
    assert.equal(band.length, sewn.topology!.masses.length);
    for (const { particle, height } of band) {
      const { y } = sewn.topology!.flat[sewn.topology!.particles.indexOf(particle)]!;
      assert.ok(nclose(height, 1 + y, 1e-15));
    }
  });

  it("rests a held tube around a post with its weight on the waist", () => {
    const sewn = cut();
    const fit = wearGarment(sewn, support);
    assert.ok(fit.success, JSON.stringify(fit));
    const { positions, extension } = fit.value;
    const { topology } = sewn;
    assert.ok(extension < 0.01);
    for (const { particles, names } of topology!.rims)
      for (const i of particles) {
        const height: number = positions[3 * i + 1]!;
        if (names.includes("waist")) assert.ok(nclose(height, 1, 1e-3), `${height}`);
        else assert.ok(nclose(height, 1 - HEIGHT, 5e-3), `${height}`);
      }
    // The cloth goes round the post instead of lying beside it.
    const faces = [0, 1, 2, 3].map((quarter) => positions.some((_, i) =>
      i % 3 === 0 && Math.floor((Math.atan2(positions[i + 2]!, positions[i]!) / Math.PI + 1) * 2) % 4 === quarter));
    assert.deepEqual(faces, [true, true, true, true]);
  });

  it("refuses another cloth, an unplaced piece and a start inside the body", () => {
    const refused = (
      input: IAutoMovieGarmentCut,
      changes: Partial<IAutoMovieGarmentSupport>,
    ): string[] => {
      const result = wearGarment(input, { ...support, ...changes });
      assert.ok(!result.success);
      return result.errors.map(({ axis }) => axis);
    };
    const sewn = cut();
    assert.deepEqual(refused({ ...sewn, placements: {} }, {
      fabric: { ...fabric, density: 0.3 }, clearance: NaN,
    }), ["fabric.density", "pieces[front].placement", "pieces[back].placement", "clearance"]);
    assert.deepEqual(refused(cut({ ...declaration, density: null }), {}), ["density"]);
    // The post reaches through the front, or holds the whole garment.
    assert.ok(refused(sewn, { wearer: post(0.18) }).length > 0);
    assert.deepEqual(refused(sewn, { wearer: post(0.25) }), ["at"]);
    // A tube 0.6 around cannot close about a post 0.69 around without stretching.
    assert.deepEqual(refused(sewn, { wearer: post(0.11) }), ["stretch"]);
  });
});
