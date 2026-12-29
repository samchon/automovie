import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeUnderwear as Underwear } from "./AutoMovieArchetypeUnderwear";

test("the briefs hold follows the wearer's rise without moving the laid split", () => {
  const measures = {
    waist: 0.7263, hips: 0.8351, seat: 0.9654, upperLeg: 0.5991, chest: 1, neck: 0.38,
    shoulderToShoulder: 0.42, shoulderSlopeFront: 20, shoulderSlopeBack: 20, hpsToBust: 0.28,
    hpsToWaistFront: 0.42, hpsToWaistBack: 0.42, waistToArmpit: 0.2, waistToUnderbust: "block",
    waistToHips: 0.1061, waistToSeat: 0.2121, waistToUpperLeg: 0.2821,
    crossSeam: 0.7194, crossSeamFront: 0.3599,
  } as const;
  for (const [rise, height] of [[0.75, 1 / 1.05], [0.6, 1], [0.75, 0.98]] as const) {
    const result = cutGarment(G.draft(undefined, {
      id: "briefs", density: 0.2, spacing: 0.02,
      parts: [Underwear.block("briefs", {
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
    for (const { translation } of Object.values(placements))
      assert.ok(Math.abs(level + translation.y) < 1e-12);
    for (const seam of topology.seams)
      if (seam.id.endsWith(".split"))
        for (const [i, row] of seam.a.entries())
          assert.equal(topology.particles[row], topology.particles[seam.b[i]!]);
  }
});
