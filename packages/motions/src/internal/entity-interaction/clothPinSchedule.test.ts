import { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyResolvedAnchor,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { validateClothExchangePins } from "./validateClothExchangePins";

const patch: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "patch",
  rest: [0, 0, 0, 1, 0, 0, 0, 0, 1],
  indices: [0, 1, 2],
  mass: [1, 1, 1],
  solver: {
    fixedStepDuration: 0.25,
    gravity: { x: 0, y: 0, z: 0 },
    drag: 0,
    iterations: 1,
    stretchCompliance: 0,
    referenceSpeed: 1,
    maxSteps: 2,
  },
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
  contact: null,
};

function pin(particle: number, x: number): IAutoMovieSoftBodyResolvedAnchor {
  return { particle, position: { x, y: 0, z: 0 } };
}

test("places changed pin positions on fixed film keys without depending on pin order", () => {
  const findings = new AutoMovieEngineViolationCollector();
  const times = validateClothExchangePins(
    {
      domain: patch,
      start: 4.125,
      dt: 0.25,
      pins: [
        [pin(0, 0), pin(1, 1)],
        [pin(1, 1), pin(0, 0.25)],
        [pin(0, 0.5), pin(1, 1)],
      ],
    },
    findings,
  );
  assert.deepEqual(times, [4.125, 4.375, 4.625]);
  assert.deepEqual(findings.items, []);
});

test("locates duplicates and substitutions against the initial material pin set", () => {
  const findings = new AutoMovieEngineViolationCollector();
  validateClothExchangePins(
    {
      domain: patch,
      start: 0,
      dt: 0.25,
      pins: [
        [pin(0, 0), pin(1, 1)],
        [pin(0, 0), pin(0, 0.25)],
        [pin(1, 1), pin(2, 0)],
      ],
    },
    findings,
  );
  assert.deepEqual(findings.items.map(({ path }) => path), [
    "$input.pins[1][1].particle",
    "$input.pins[2][1].particle",
  ]);
});

test("refuses an over-budget pin schedule before placing any film keys", () => {
  const findings = new AutoMovieEngineViolationCollector();
  const pins: IAutoMovieSoftBodyResolvedAnchor[] = [pin(0, 0)];
  assert.deepEqual(
    validateClothExchangePins(
      { domain: patch, start: 0, dt: 0.25, pins: [pins, pins, pins, pins] },
      findings,
    ),
    [],
  );
  assert.deepEqual(findings.items.map(({ kind, path }) => [kind, path]), [
    ["range", "$input.pins"],
  ]);
});
