import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { derivedId } from "./derivedId";

const DOMAIN = { id: "floor", sources: [{ id: "bath/tap" }], drains: [{ id: "bath/gully" }] } as unknown as IAutoMovieFluidDomain;

void test("names a lowered source or drain zone/port", (): void => {
  assert.equal(derivedId("bath", "gully", DOMAIN, "source"), "bath/gully");
  assert.equal(derivedId("bath", "tap", DOMAIN, "drain"), "bath/tap");
});

void test("refuses a name the domain already declares for that kind", (): void => {
  assert.throws(() => derivedId("bath", "tap", DOMAIN, "source"), /fluid domain "floor" already declares a source named "bath\/tap"/);
  assert.throws(() => derivedId("bath", "gully", DOMAIN, "drain"), /fluid domain "floor" already declares a drain named "bath\/gully"/);
});
