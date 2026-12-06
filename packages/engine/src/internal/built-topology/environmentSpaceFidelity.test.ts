import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpaceFidelity } from "./environmentSpaceFidelity";

const space = (id: string, parent: string | null, volume: boolean, fidelity?: string) => ({
  id,
  parent,
  cells: volume ? [{ planes: [] }] : [],
  ...(fidelity === undefined ? {} : { fidelity }),
});
const ENVIRONMENT = {
  id: "house",
  spaces: [
    space("house-root", null, false),
    space("upper", "house-root", true),
    space("attic", "upper", true, "faceted"),
    space("garden", null, false),
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("reads faceted when any stated volume in the subtree is faceted", (): void => {
  assert.equal(environmentSpaceFidelity(ENVIRONMENT, "house-root"), "faceted");
  assert.equal(environmentSpaceFidelity(ENVIRONMENT, "attic"), "faceted");
});

void test("reads exact for stated exact volumes and unstated with none", (): void => {
  const exact = {
    ...ENVIRONMENT,
    spaces: ENVIRONMENT.spaces.filter((candidate) => candidate.id !== "attic"),
  } as IAutoMovieBuiltEnvironment;
  assert.equal(environmentSpaceFidelity(exact, "upper"), "exact");
  assert.equal(environmentSpaceFidelity(ENVIRONMENT, "garden"), "unstated");
  assert.throws(() => environmentSpaceFidelity(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
