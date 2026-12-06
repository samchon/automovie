import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { liftFits } from "./liftFits";

const layer = (fields: object): IAutoMovieLoftChain.ILayer => fields as IAutoMovieLoftChain.ILayer;

void test("fits a layer whose every present lift row has the order's length", (): void => {
  assert.equal(liftFits(layer({}), 3), true);
  assert.equal(liftFits(layer({ lift: [0, 0, 0], liftSlopes: [0, 0, 0], liftCurvatures: [0, 0, 0] }), 3), true);
});

void test("refuses any lift row of another length", (): void => {
  assert.equal(liftFits(layer({ lift: [0, 0] }), 3), false);
  assert.equal(liftFits(layer({ liftSlopes: [0, 0, 0, 0] }), 3), false);
  assert.equal(liftFits(layer({ liftCurvatures: [0] }), 3), false);
});
