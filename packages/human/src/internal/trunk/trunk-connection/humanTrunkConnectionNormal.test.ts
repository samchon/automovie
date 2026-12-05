import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanTrunkConnection,
} from "@automovie/interface";
import { AutoMovieEngineViewSection } from "@automovie/engine";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkConnectionNormal } from "./humanTrunkConnectionNormal";

const definition = {
  band: [1440, 1500],
  planeOrigin: [20, 1480, 0],
  slope: -0.25,
  extents: [55, 60, 45, 60],
} as unknown as IAutoMovieHumanHeadNeckCurves.IDefinition;

test("Normal trunk connection stands at the band's top on the sloped plane", () => {
  const c: IAutoMovieHumanTrunkConnection.IDefinition =
    humanTrunkConnectionNormal(definition);
  assert.equal(c.boundary.y, 1500);
  // x = 20 - 0.25 (1500 - 1480).
  assert.deepEqual(c.boundary.frame.origin, [15, 1500, 0]);
  assert.deepEqual(c.boundary.frameSlopes.origin, [-0.25, 1, 0]);
  assert.deepEqual(c.boundary.frameCurvatures.origin, [0, 0, 0]);
});

test("Normal trunk connection is a level cylinder of fixed X/Z axes", () => {
  const c: IAutoMovieHumanTrunkConnection.IDefinition =
    humanTrunkConnectionNormal(definition);
  assert.deepEqual(c.boundary.frame.u, [1, 0, 0]);
  assert.deepEqual(c.boundary.frame.v, [0, 0, 1]);
  for (const row of [c.boundary.frameSlopes, c.boundary.frameCurvatures]) {
    assert.deepEqual(row.u, [0, 0, 0]);
    assert.deepEqual(row.v, [0, 0, 0]);
  }
});

test("Normal trunk connection carries the extents and elliptic shoulders without derivatives", () => {
  const c: IAutoMovieHumanTrunkConnection.IDefinition =
    humanTrunkConnectionNormal(definition);
  assert.deepEqual(c.field.inputs.extents, [
    [55, 0, 0],
    [60, 0, 0],
    [45, 0, 0],
    [60, 0, 0],
  ]);
  for (const s of c.field.inputs.shoulders)
    assert.deepEqual(s, [AutoMovieEngineViewSection.ELLIPSE, 0, 0]);
});
