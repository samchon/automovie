import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { declareHumanUnderwear } from "../../../executable/capture/underwear/declareHumanUnderwear";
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
  top: "bra" | "none",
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
  const dressing = declareHumanUnderwear(skin, { top, bottom: "boxerBriefs", color: "#124155" }, [
    { bone: "leftUpperLeg", abduction: 10, flexion: null, twist: null },
    { bone: "rightUpperLeg", abduction: 10, flexion: null, twist: null },
  ]);
  assert.equal(dressing.wearer.type, "surface");
  assert.notDeepEqual(dressing.wearer.joints.leftLowerLeg, binding.value.neutral.joints.leftLowerLeg);
  let fit: IAutoMovieGarmentStretchFit;
  if (top === "none") {
    // The Bibi block lowers the armhole by 4.5% of the armpit tape.
    // This wearer has less room than that between the fullest chest and armpit.
    const { hpsToWaistBack, waistToArmpit, hpsToBust } = taken.value.measures;
    assert.ok(hpsToWaistBack - 0.955 * waistToArmpit >= hpsToBust);
    const compiler = new AutoMovieCompiler();
    try {
      const refused = compiler.model.product(declareHumanUnderwear(skin, {
        top: "bra", bottom: "boxerBriefs", color: "#124155",
      }), { type: "fit" });
      assert.ok(!refused.success);
      assert.deepEqual(refused.errors.map(({ kind, path }) => ({ kind, path })), [
        { kind: "range", path: "$.layers[1].garment.measures.waistToArmpit" },
      ]);
    } finally {
      compiler.close();
    }
  }
  const compiler = new AutoMovieCompiler();
  try {
    const result = compiler.model.product(dressing, { type: "fit" });
    if (!result.success) assert.fail(JSON.stringify(result.errors.map(({ path, reason }) => ({ path, reason }))));
    fit = result.value;
  } finally {
    compiler.close();
  }
  assert.deepEqual(fit.layers.map(({ name }) => name), top === "bra" ? ["boxerBriefs", "bra"] : ["boxerBriefs"]);
  const report: IAutoMovieGarmentStretchFit.IReport = fit.update(
    dressing.wearer.positions,
    fit.layers.map(({ positions }) => new Float32Array(positions.length)),
  );
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.regions.map(({ name }) => name).sort(), top === "bra" ? ["chest", "pelvis"] : ["pelvis"]);
  for (const region of report.regions) {
    assert.ok(region.success && region.required > 0, JSON.stringify(region));
    assert.equal(region.uncovered, 0);
    assert.equal(region.unresolved, 0);
    assert.equal(region.reason, null);
  }
}
