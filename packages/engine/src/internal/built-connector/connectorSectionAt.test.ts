import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { connectorSectionAt } from "./connectorSectionAt";

const ENVIRONMENT = {
  id: "house",
  connectors: [
    { id: "stair", width: 1.4, clearHeight: 2.2 },
    { id: "hole", width: 1 },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("reads the section at a fraction of the route", (): void => {
  assert.deepEqual(connectorSectionAt(ENVIRONMENT, "stair", 0), { width: 1.4, clearHeight: 2.2 });
  assert.deepEqual(connectorSectionAt(ENVIRONMENT, "stair", 1), { width: 1.4, clearHeight: 2.2 });
});

void test("refuses a fraction outside the route, a missing section and an unknown connector", (): void => {
  assert.throws(
    () => connectorSectionAt(ENVIRONMENT, "stair", 1.5),
    /connector "stair" of built environment "house" can only be sectioned within \[0, 1\], but was asked at 1.5/,
  );
  assert.throws(() => connectorSectionAt(ENVIRONMENT, "hole", 0.5), /connector "hole" of built environment "house" states no usable section/);
  assert.throws(() => connectorSectionAt(ENVIRONMENT, "ramp", 0.5), /has no connector "ramp"/);
});
