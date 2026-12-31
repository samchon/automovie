import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { layHumanHeadLayout } from "./layHumanHeadLayout";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

test("a contour refusal names the phase after preparing the complete chart guide", () => {
  const phases: string[] = [];
  const result = prepareHumanSkinSurface.shell(createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.averageWoman), {
    readLayout: (input) => layHumanHeadLayout(input),
    constructionPhase(name) {
      phases.push(name);
      if (name === "human.contour") throw new RangeError("contour unavailable");
    },
    observe(name, run) {
      assert.notEqual(name, "human.sealLips");
      assert.notEqual(name, "human.registerSurface");
      return run();
    },
  });
  assert.equal(result.success, false);
  assert.deepEqual(phases.slice(-4), ["human.composeSkin", "human.prepareField", "human.buildCharts", "human.contour"]);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["surface", "contour"]]);
  assert.equal(result.errors[0]!.reason, "contour unavailable");
});
