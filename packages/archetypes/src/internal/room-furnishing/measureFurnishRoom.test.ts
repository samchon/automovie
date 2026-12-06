import type { IAutoMovieModel } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { measureFurnishRoom } from "./measureFurnishRoom";

test("refuses a model with no vertex to measure, naming it", (): void => {
  const empty = { id: "ghost", skeleton: null, parts: [], materials: [] } as unknown as IAutoMovieModel;
  assert.throws(() => measureFurnishRoom(empty), /^Error: ghost has no measurable furniture geometry$/);
});
