import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { ISpan } from "./ISpan";
import { fit } from "./fit";

describe("fit", () => {
  const v = (x: number): IAutoMovieVector3 => ({ x, y: 0, z: 0 });
  const span: ISpan = { inverse: 1, weight: 1, scales: [1, 1, 1, 1], displacement: v(1) };

  test("frees the end accelerations and jerks into the zero-snap smoothstep 3u² − 2u³", () => {
    const fixed = [v(0), v(0), undefined, undefined, v(1), v(0), undefined, undefined];
    const derivatives = fit([span], fixed);
    assert.ok(derivatives !== null);
    const want: number[] = [0, 0, 6, -12, 1, 0, -6, -12];
    derivatives.forEach((d: IAutoMovieVector3, i: number): void => {
      assert.ok(nclose(d.x, want[i]!, 1e-9), `${i}`);
      assert.ok(d.y === 0 && d.z === 0, `${i}`);
    });
  });

  test("keeps every fixed derivative as given", () => {
    const fixed = [v(0), v(0.5), v(0), v(1), v(1), v(0), v(0), v(0)];
    assert.deepEqual(fit([span], fixed), fixed);
  });

  test("refuses a free block that loses definiteness", () => {
    const fixed = [v(0), v(0), undefined, undefined, v(1), v(0), undefined, undefined];
    assert.equal(fit([{ ...span, weight: 0 }], fixed), null);
  });
});
