import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineLateralWindow } from "./IEquineLateralWindow";
import { spansOfEquineLateral } from "./spansOfEquineLateral";

describe("spansOfEquineLateral", (): void => {
  test("spans each figure's window and reads its entry share", (): void => {
    const windows: IEquineLateralWindow[] = [
      { kind: "shoulder-in", from: 1, to: 4, blend: 0.5, yaw: 30 },
      { kind: "leg-yield", from: 5, to: 9, blend: 1, yaw: -15 },
    ];
    const spans = spansOfEquineLateral(windows);
    assert.deepEqual(spans.map((span) => [span.start, span.end, span.window]), [
      [1, 4, windows[0]],
      [5, 9, windows[1]],
    ]);
    assert.equal(spans[0]?.entered(2.5), 1);
    assert.equal(spans[1]?.entered(5), 0);
  });
});
