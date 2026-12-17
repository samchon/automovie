import { AutoMovieArchetypeUnderwear as Underwear } from "@automovie/archetypes";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieHumanGarmentWearer as Wearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";

/** Verify the same master used for rig and archive checks, without preparing a second body. */
export function checkHumanGarmentSurface(skin: IAutoMovieHumanPreparedSkin): void {
  const binding = Wearer.prepare(skin);
  assert.ok(binding.success);
  const wearer = binding.value.neutral;
  const result = Underwear.verifyPresentation({
    revision: "neutral", current: () => "neutral", wearer, positions: wearer.positions,
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors).slice(0, 2500));
  assert.ok(result.value.report.success);
  assert.deepEqual(new Set(result.value.layers.map((layer) => layer.name)), new Set(["boxerBriefs", "bra"]));
  for (const region of result.value.report.regions) {
    assert.ok(region.requiredArea > 0 && region.success);
    assert.equal(region.openings.length, 0);
    assert.equal(region.uncovered.length, 0);
  }
}
