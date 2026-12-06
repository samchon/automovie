import type { IAutoMovieQuantityContributor } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sumContributors } from "./sumContributors";

void test("sums contributor values in order and gives zero for none", (): void => {
  assert.equal(sumContributors([]), 0);
  assert.equal(
    sumContributors([{ value: 0.25 }, { value: 1.5 }, { value: 2 }] as IAutoMovieQuantityContributor[]),
    3.75,
  );
});
