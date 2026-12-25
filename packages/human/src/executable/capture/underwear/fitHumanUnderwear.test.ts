import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

const { smallWoman, largeWoman, averageMan } = HUMAN_TEST_PEOPLE;

const sharedStore = useHumanTestSharedStore();
let compiler: AutoMovieCompiler;
beforeAll((): void => {
  compiler = new AutoMovieCompiler({ shared: sharedStore.store() });
});
afterAll((): void => {
  compiler?.close();
});

/**
 * The report judges the whole of each garment: its stretch in every direction of the
 * cloth, its clearance from the skin, and skin that no cloth reaches but across a hollow.
 */
describe.each(Object.entries({ smallWoman, largeWoman, averageMan }))("the sports set of the %s", (_, person): void => {
  test("covers its regions within the cloth's stretch and enters neither the skin nor the layer below", (): void => {
    const skin: IAutoMovieHumanPreparedSkin = prepareHumanMasterSkin(person);
    const fit: IAutoMovieGarmentStretchFit =
      fitHumanUnderwear(skin, { top: "bra", bottom: "boxerBriefs", color: "#124155" }, compiler);
    const report: IAutoMovieGarmentStretchFit.IReport = fit.update(
      skin.bodyMesh.positions, fit.layers.map(({ positions }) => new Float32Array(positions.length)), true,
    );
    assert.ok(report.success, describeHumanGarmentCoverage(report));
    assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["chest", "pelvis"]);
    assert.deepEqual(report.contacts!.filter(({ gap }) => gap < 0), []);
  }, 900_000);
});
