import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieQuantityContributor } from "@automovie/interface";


import { sumContributors } from "./sumContributors";

void test("sums contributor values in order and gives zero for none", (): void => {
  assert.equal(sumContributors([]), 0);
  assert.equal(
    sumContributors([{ value: 0.25 }, { value: 1.5 }, { value: 2 }] as IAutoMovieQuantityContributor[]),
    3.75,
  );
});
