import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanDigitCaliperCarrier } from "./IHumanDigitCaliperCarrier";
import type { IHumanNativeBuildParams } from "./IHumanNativeBuildParams";
import { resolveHumanDigitCaliper } from "./resolveHumanDigitCaliper";

describe("resolveHumanDigitCaliper", (): void => {
  const sites: IHumanNativeBuildParams["digits"] = {
    finger: { family: "second", station: 7 },
    toe: { family: "distal", station: 3 },
  };
  const digits: IHumanDigitCaliperCarrier[] = [
    { limb: "arm", knuckle: true, family: { name: "first", knots: [0, 9] } },
    { limb: "arm", knuckle: true, family: { name: "second", knots: [2, 8] } },
    { limb: "leg", knuckle: true, family: { name: "distal", knots: [3, 6] } },
  ];

  test("the named site survives digit reordering and includes endpoints", (): void => {
    assert.equal(resolveHumanDigitCaliper(digits, "finger", sites), sites.finger);
    assert.equal(
      resolveHumanDigitCaliper(digits.slice().reverse(), "toe", sites),
      sites.toe,
    );
  });

  test("another knuckle cannot replace a missing or shortened carrier", (): void => {
    assert.throws(
      () => resolveHumanDigitCaliper(digits.slice(0, 1), "finger", sites),
      /second/,
    );
    assert.throws(
      () => resolveHumanDigitCaliper(digits, "finger", {
        ...sites,
        finger: { family: "second", station: 9 },
      }),
      /outside/,
    );
  });
});
