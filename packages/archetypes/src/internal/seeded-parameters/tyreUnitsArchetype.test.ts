import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tyreUnitsArchetype } from "./tyreUnitsArchetype";

test("adds both sidewalls, width times aspect, to the rim diameter in metres", (): void => {
  for (const [width, aspect, rim, diameter] of [
    // 15 in is 0.381 m; a 185/60 sidewall is 0.111 m.
    [185, 60, 15, 0.603],
    // 16 in is 0.4064 m; a 205/55 sidewall is 0.11275 m.
    [205, 55, 16, 0.6319],
    // A zero-aspect tyre is the bare rim.
    [205, 0, 17, 0.4318],
  ] satisfies [number, number, number, number][])
    assert.ok(
      Math.abs(tyreUnitsArchetype(width, aspect, rim) - diameter) <= 1e-15,
      `${width}/${aspect}R${rim}`,
    );
});
