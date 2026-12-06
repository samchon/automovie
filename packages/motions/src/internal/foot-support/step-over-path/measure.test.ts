import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { WALK_ROOT_REFERENCE_HIP } from "../../locomotion/WALK_ROOT_REFERENCE_HIP";
import { WINDOWS } from "./WINDOWS";
import { measure } from "./measure";

test("lasts 2.4 s at the reference hip, scaled by the square root of the hip and by the tempo", () => {
  assert.ok(nclose(measure(WALK_ROOT_REFERENCE_HIP).duration, 2.4, 1e-12));
  assert.ok(nclose(measure(4 * WALK_ROOT_REFERENCE_HIP, 0.5).duration, 2.4, 1e-12));
});

test("puts the leading and trailing swings on the stock window shares of the duration", () => {
  const clock = measure(WALK_ROOT_REFERENCE_HIP, 1.5);
  assert.deepEqual(
    [clock.leading.start, clock.leading.end, clock.trailing.start, clock.trailing.end],
    WINDOWS.map((share: number): number => share * clock.duration),
  );
});
