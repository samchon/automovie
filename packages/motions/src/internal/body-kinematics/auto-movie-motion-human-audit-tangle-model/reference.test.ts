import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reference } from "./reference";

test("reads the row-major baseline cell of segment i in segment j", () => {
  const cells = Array.from({ length: 6 }, (_, k) => new Float64Array([k]));
  const model = { parts: [{}, {}, {}], baseline: cells } as unknown as IAutoMovieMotionHumanAuditTangleModel.IModel;
  assert.equal(reference(model, 0, 2), cells[2]);
  assert.equal(reference(model, 1, 0), cells[3]);
});
