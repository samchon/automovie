import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeUnderwear } from "./AutoMovieArchetypeUnderwear";

test("the briefs hold follows the wearer's rise without moving the laid split", () => {
  const average = {
    waist: 0.7263, hips: 0.8351, seat: 0.9654, upperLeg: 0.5991, chest: 1, neck: 0.38,
    shoulderToShoulder: 0.42, shoulderSlopeFront: 20, shoulderSlopeBack: 20, hpsToBust: 0.28,
    hpsToWaistFront: 0.42, hpsToWaistBack: 0.42, waistToArmpit: 0.2, waistToUnderbust: "block",
    waistToHips: 0.1061, waistToSeat: 0.2121, waistToUpperLeg: 0.2821,
    crossSeam: 0.7194, crossSeamFront: 0.3599,
  } as const;
  for (const [rise, height, measures] of [
    [0.75, 1 / 1.05, average], [0.6, 1, average], [0.75, 0.98, average],
    [0.75, 0.97, {
      ...average, waist: 0.72629, hips: 0.83634, seat: 0.96761,
      waistToHips: 0.10706, waistToSeat: 0.21412, waistToUpperLeg: 0.28012,
      crossSeam: 0.71975, crossSeamFront: 0.34852,
    }],
  ] as const) {
    const result = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "briefs", density: 0.2, spacing: 0.02,
      parts: [AutoMovieArchetypeUnderwear.block("briefs", {
        measures, segments: 8, allowance: 0, fit: "close", cut: { briefs: { rise, height } },
      })],
    }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { holds, placements, solution, topology } = result.value;
    assert.ok(topology);
    const level = holds[0]?.level;
    assert.ok(level !== undefined);
    const depth = measures.waistToSeat - rise * (measures.waistToSeat - measures.waistToHips);
    assert.ok(Math.abs(level + depth) < 1e-12);
    assert.ok(Math.abs(solution.band! - depth * height) < 1e-12);
    // The hold levels the rim, so any dip in the flat cut shortens the
    // centre seam. Measure the sewn path through the fork on each side.
    for (const side of ["left", "right"]) {
      let length = 0;
      for (const face of ["front", "back"]) {
        const panel = result.value.pattern.panels.find(({ id }) => id === side + "." + face)!;
        const centre = panel.edges.find(({ id }) => id === "centre")!.points;
        length += Math.abs(centre[0]!.y - centre.at(-1)!.y);
        if (face === "front")
          assert.ok(Math.abs(length - (solution.splitDepth! - depth * height)) < 1e-9,
            JSON.stringify({ length, expected: solution.splitDepth! - depth * height }));
      }
      assert.ok(Math.abs(length - height * (measures.crossSeam - 2 * depth)) < 1e-9);
    }
    for (const { translation } of Object.values(placements))
      assert.ok(Math.abs(level + translation.y) < 1e-12);
    for (const seam of topology.seams)
      if (seam.id.endsWith(".split"))
        for (const [i, row] of seam.a.entries())
          assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
  }
  const shaped = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "briefs", density: 0.2, spacing: 0.02,
    parts: [AutoMovieArchetypeUnderwear.block("briefs", {
      measures: average, segments: 8, allowance: 0, fit: "close",
      block: { briefs: { dip: AutoMovieArchetypeUnderwear.BLOCKS.briefs.dip } },
    })],
  }));
  assert.ok(shaped.success, shaped.success ? "" : JSON.stringify(shaped.errors));
  const waist = shaped.value.pattern.panels[0]!.edges.find(({ id }) => id === "waist")!.points;
  assert.notEqual(waist[0]!.y, waist.at(-1)!.y);
});
