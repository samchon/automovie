import type {
  IAutoMoviePatternCandidate,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { validateCandidate } from "./validateCandidate";

const ZONE = {
  id: "field",
  reach: { u: 0.5, v: 0.5 },
} as IAutoMovieSurfacePatternZone;

function candidate(
  change: Partial<IAutoMoviePatternCandidate>,
): IAutoMoviePatternCandidate {
  return {
    id: "t",
    center: { u: 0.25, v: 0.25 },
    size: { u: 0.5, v: 0.5 },
    rotationDeg: 0,
    grainDeg: 0,
    mirror: false,
    ...change,
  };
}

void test("returns the corners of a module inside its reach and records its id", (): void => {
  const seen: Set<string> = new Set();
  const corners = validateCandidate(ZONE, candidate({}), { u: 0, v: 0 }, seen);
  assert.deepEqual(
    corners.map((corner): number[] => [corner.u, corner.v]),
    [
      [0, 0],
      [0.5, 0],
      [0.5, 0.5],
      [0, 0.5],
    ],
  );
  assert.deepEqual([...seen], ["t"]);
});

void test("refuses a repeated module id within the zone", (): void => {
  assert.throws(
    () => validateCandidate(ZONE, candidate({}), { u: 0, v: 0 }, new Set(["t"])),
    /pattern zone "field" module id "t" must be unique/,
  );
});

void test("refuses a module size that is not positive", (): void => {
  assert.throws(
    () =>
      validateCandidate(
        ZONE,
        candidate({ size: { u: 0, v: 0.5 } }),
        { u: 0, v: 0 },
        new Set(),
      ),
    /pattern module "field\/t" size u must be > 0/,
  );
  assert.throws(
    () =>
      validateCandidate(
        ZONE,
        candidate({ size: { u: 0.5, v: -1 } }),
        { u: 0, v: 0 },
        new Set(),
      ),
    /pattern module "field\/t" size v must be > 0/,
  );
});

void test("refuses a corner beyond the reach on either axis, but not one on it", (): void => {
  assert.doesNotThrow(() =>
    validateCandidate(
      ZONE,
      candidate({ center: { u: 0.25, v: 0.25 } }),
      { u: 0.5, v: 0.5 },
      new Set(),
    ),
  );
  assert.throws(
    () =>
      validateCandidate(
        ZONE,
        candidate({ center: { u: 0.5, v: 0.25 } }),
        { u: 0, v: 0 },
        new Set(),
      ),
    /pattern module "field\/t" reaches beyond the declared reach of its cell origin/,
  );
  assert.throws(
    () =>
      validateCandidate(
        ZONE,
        candidate({ center: { u: 0.25, v: -0.5 } }),
        { u: 0, v: 0 },
        new Set(),
      ),
    /reaches beyond the declared reach/,
  );
});
