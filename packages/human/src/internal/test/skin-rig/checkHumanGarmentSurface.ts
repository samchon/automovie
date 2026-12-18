import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { fitHumanUnderwear } from "../../../executable/capture/underwear/fitHumanUnderwear";
import { AutoMovieHumanGarmentWearer as Wearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";

/**
 * Verify the same master used for rig and archive checks, without preparing a second body.
 *
 * The fullest chest and seat of the skin are at least the record's girths at its
 * own levels and the narrowest waist at most, within the 9 mm that ISO 20685-1
 * allows between a scan and a tape on a large circumference.
 */
export function checkHumanGarmentSurface(
  skin: IAutoMovieHumanPreparedSkin,
  record: Pick<IAutoMovieHumanBodyMeasures,
    "chestCircumference" | "waistCircumference" | "hipCircumference">,
): void {
  const binding = Wearer.prepare(skin);
  assert.ok(binding.success);
  const taken = binding.value.measure();
  assert.ok(taken.success, JSON.stringify(taken));
  const { chest, waist, seat } = taken.value.measures;
  const found = { chest, waist, seat, record };
  assert.ok(1000 * chest >= record.chestCircumference - 9, JSON.stringify(found));
  assert.ok(1000 * seat >= record.hipCircumference - 9, JSON.stringify(found));
  assert.ok(1000 * waist <= record.waistCircumference + 9, JSON.stringify(found));
  const fit: IAutoMovieGarmentStretchFit =
    fitHumanUnderwear(skin, { top: "bra", bottom: "boxerBriefs", color: "#124155" });
  assert.deepEqual(fit.layers.map(({ name }) => name), ["boxerBriefs", "bra"]);
  const report: IAutoMovieGarmentStretchFit.IReport = fit.update(
    binding.value.neutral.positions,
    fit.layers.map(({ positions }) => new Float32Array(positions.length)),
  );
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["chest", "pelvis"]);
  for (const region of report.regions) {
    assert.ok(region.success && region.required > 0, JSON.stringify(region));
    assert.equal(region.uncovered, 0);
    assert.equal(region.unresolved, 0);
    assert.equal(region.reason, null);
  }
}
