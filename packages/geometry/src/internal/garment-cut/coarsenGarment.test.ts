import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentControl, IAutoMovieGarmentCut, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ICutInput } from "./ICutInput";
import { coarsenGarment } from "./coarsenGarment";
import { cutGarment } from "./cutGarment";

/** A sheet two metres wide and one high, whose lower side hangs by the given depth. */
function cut(change: Partial<ICutInput["garment"]> = {}, sag: number = 0): IAutoMovieGarmentCut {
  // The sides of an unsewn sheet are openings like the others.
  const side = change.seams ? {} : { opening: "side" };
  const result = cutGarment({sections: {}, garment: {
    name: "sheet", density: 0.2, spacing: 0.1, seams: [],
    pieces: [{ id: "front", grain: { x: 0, y: 1 }, runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0, opening: "hem",
        ...(sag ? { segments: 64, bend: [{ x: 2 / 3, y: -4 / 3 * sag }, { x: 4 / 3, y: -4 / 3 * sag }] } : {}) },
      { id: "right", from: { x: 2, y: 0 }, allowance: 0, ...side },
      { id: "top", from: { x: 2, y: 1 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: 0, y: 1 }, allowance: 0, ...side },
    ] }], ...change,
  } });
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

const SLEEVE: Partial<ICutInput["garment"]> = { seams: [{ id: "arm", mark: true,
  a: [{ panel: "front", edge: "right", from: 0, to: 1 }], b: [{ panel: "front", edge: "left", from: 1, to: 0 }] }] };

function coarsen(garment: IAutoMovieGarmentCut, spacing: number): IAutoMovieGarmentControl {
  const result = coarsenGarment(garment, spacing);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/** Farthest that a vertex lies from its place on the other mesh of an unsewn sheet. */
function apart(places: readonly IAutoMovieGarmentControl.IPlace[], from: IAutoMovieGarmentTopology, onto: IAutoMovieGarmentTopology): number {
  return Math.max(...from.flat.map(({ x, y }, vertex) => {
    const { particles, weights } = places[from.particles[vertex]!]!;
    const point = particles.map((particle) => onto.flat[onto.particles.indexOf(particle)]!);
    return Math.hypot(x - point.reduce((sum, p, i) => sum + weights[i]! * p.x, 0),
      y - point.reduce((sum, p, i) => sum + weights[i]! * p.y, 0));
  }));
}

describe("coarsenGarment", () => {
  it("places every particle of a straight sheet at its own place both ways", () => {
    const garment = cut();
    const { topology, shown, taken } = coarsen(garment, 0.4);
    assert.ok(4 * topology.masses.length < garment.topology!.masses.length);
    assert.equal(shown.length, garment.topology!.masses.length);
    assert.equal(taken.length, topology.masses.length);
    for (const { weights } of [...shown, ...taken]) assert.ok(nclose(weights.reduce((a, b) => a + b, 0), 1, 1e-12));
    assert.ok(apart(shown, garment.topology!, topology) < 1e-9);
    assert.ok(apart(taken, topology, garment.topology!) < 1e-9);
    assert.ok(nclose(topology.masses.reduce((a, b) => a + b, 0), garment.topology!.masses.reduce((a, b) => a + b, 0), 1e-12));
  });

  it("keeps a sleeve's hem on the hem and its seam on the seam", () => {
    const { topology: full } = cut(SLEEVE);
    const { topology, shown } = coarsen(cut(SLEEVE), 0.4);
    const rim = (of: IAutoMovieGarmentTopology, name: string): Set<number> =>
      new Set(of.rims.find(({ names }) => names.includes(name))!.particles);
    for (const name of ["hem", "waist"])
      for (const particle of rim(full!, name))
        assert.ok(shown[particle]!.particles.every((target) => rim(topology, name).has(target)), `${name} ${particle}`);
    const seam = new Set(topology.seams[0]!.a.map((vertex) => topology.particles[vertex]!));
    for (const vertex of full!.seams[0]!.a)
      assert.ok(shown[full!.particles[vertex]!]!.particles.every((target) => seam.has(target)), `${vertex}`);
  });

  it("departs from a curved hem by no more than the curve leaves its chords", () => {
    const garment = cut({}, 0.1);
    const { topology, shown } = coarsen(garment, 0.4);
    // The hem is a parabola with a second derivative of twice its sag. A chord c leaves it by c² / 8 times that at most.
    const gap: number = apart(shown, garment.topology!, topology);
    assert.ok(gap > 0 && gap <= 2 * 0.1 * 0.4 ** 2 / 8, `${gap}`);
  });

  it("refuses a spacing that is no coarser, one that loses an opening, and a pattern that is never sewn", () => {
    assert.ok(!coarsenGarment(cut(), 0.1).success);
    const lost = coarsenGarment(cut(SLEEVE), 5);
    assert.ok(!lost.success);
    assert.match(lost.errors[0]!.reason, /opening/);
    assert.ok(!coarsenGarment(cut({ density: null }), 0.4).success);
  });
});
