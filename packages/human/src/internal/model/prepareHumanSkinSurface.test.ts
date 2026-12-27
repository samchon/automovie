import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

test("a preparation without a needed bind station is refused", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none)), [["unsupported", ["human", "observations"], null]]);
  const [first] = bind;
  assert.deepEqual(kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) })), [["reference", ["bind"], first!.id]]);
});
