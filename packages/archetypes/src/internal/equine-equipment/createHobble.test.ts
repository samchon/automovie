import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_HOBBLE_CUFF } from "./EQUINE_HOBBLE_CUFF";
import { createHobble } from "./createHobble";

describe("createHobble", (): void => {
  const cannon: number = 0.03;

  test("closes a cuff round each cannon at either end of the strap", (): void => {
    const hobble = createHobble(cannon, { strap: 0.4 });
    const cuff = (id: string): IAutoMovieModelPart | undefined => hobble.parts.find((part: IAutoMovieModelPart): boolean => part.id === id);
    const left = cuff("leftCuff");
    const right = cuff("rightCuff");
    assert.ok(left !== undefined && left.transform !== null);
    assert.ok(right !== undefined && right.transform !== null);
    assert.ok(Math.abs(left.transform.translation.x - 0.2) <= 1e-12);
    assert.ok(Math.abs(right.transform.translation.x + 0.2) <= 1e-12);
    assert.ok(hobble.parts.some((part: IAutoMovieModelPart): boolean => part.id === "strap"));
  });

  test("builds the same hobble from the same parameters", (): void => {
    assert.equal(JSON.stringify(createHobble(cannon, { strap: 0.4 })), JSON.stringify(createHobble(cannon, { strap: 0.4 })));
  });

  test("refuses a cannon or strap that is not positive, and a strap no longer than its two cuffs", (): void => {
    assert.throws((): unknown => createHobble(0, { strap: 0.4 }), RangeError);
    assert.throws((): unknown => createHobble(cannon, { strap: 0 }), RangeError);
    const ring: number = cannon + EQUINE_HOBBLE_CUFF.thickness;
    assert.throws((): unknown => createHobble(cannon, { strap: 2 * ring }), RangeError);
    assert.doesNotThrow((): unknown => createHobble(cannon, { strap: 2 * ring + 0.01 }));
  });
});
