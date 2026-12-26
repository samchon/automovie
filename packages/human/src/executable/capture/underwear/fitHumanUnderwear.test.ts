import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { takeHumanProduct } from "../../takeHumanProduct";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

const { smallWoman, largeWoman, averageMan } = HUMAN_TEST_PEOPLE;

let compiler: AutoMovieCompiler | undefined;
const placements: ("execute" | "reuse")[] = [];
const sharedStore = useHumanTestSharedStore((): void => {
  compiler?.close();
});
beforeAll((): void => {
  compiler = new AutoMovieCompiler({
    shared: sharedStore.store(),
    observe(event): void {
      if (event.name === "human.layers" && (event.type === "execute" || event.type === "reuse"))
        placements.push(event.type);
    },
  });
});

/**
 * The report judges the whole of each garment: its stretch in every direction of the
 * cloth, its clearance from the skin, and skin that no cloth reaches but across a hollow.
 */
describe.each(Object.entries({ smallWoman, largeWoman, averageMan }))("the sports set of the %s", (_, person): void => {
  test("covers its regions within the cloth's stretch and enters neither the skin nor the layer below", (): void => {
    const skin: IAutoMovieHumanPreparedSkin = prepareHumanMasterSkin(person);
    placements.length = 0;
    const answer = fitHumanUnderwear(skin, { top: "bra", bottom: "boxerBriefs", color: "#124155" }, compiler);
    const fit: IAutoMovieGarmentStretchFit = takeHumanProduct("the fitted sports set", answer);
    const draw: Float32Array[] = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const report: IAutoMovieGarmentStretchFit.IReport = fit.update(skin.bodyMesh.positions, draw, true);
    const names: string[] = fit.layers.map(({ name }) => name);
    const details: string = JSON.stringify({
      placements, names, errors: answer.success ? [] : answer.errors, warnings: answer.warnings ?? [], report,
    });
    assert.ok(report.success, `${describeHumanGarmentCoverage(report)} ${details}`);
    assert.ok(answer.success, details);
    assert.equal(placements.length, 1, details);
    assert.deepEqual(names, ["boxerBriefs", "bra"], details);
    for (const [index, layer] of fit.layers.entries())
      assert.deepEqual(draw[index], Float32Array.from(layer.positions));
    assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["chest", "pelvis"]);
    for (const region of report.regions) {
      assert.ok(region.success && region.required > 0, details);
      assert.equal(region.reason, null, details);
      assert.equal(region.uncovered, 0, details);
      assert.equal(region.unresolved, 0, details);
    }
    assert.deepEqual(report.findings ?? [], [], details);
    assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [
      [null, "boxerBriefs"], [null, "bra"], ["boxerBriefs", "bra"],
    ], details);
    assert.deepEqual(report.contacts!.filter(({ gap }) => gap < 0), []);
    for (const { at, gap } of report.contacts!) {
      assert.ok(gap >= 0 && gap < Infinity, details);
      for (const coordinate of [at.x, at.y, at.z]) assert.ok(Math.abs(coordinate) < Infinity, details);
    }
  }, 900_000);
});
