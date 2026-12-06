import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFootPitchAt } from "./humanFootPitchAt";

const close = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);

describe("humanFootPitchAt", (): void => {
  test("reads a toe raised as far as it reaches forward at 45 degrees", (): void => {
    // Heading 0 looks along +z, heading 90 along +x.
    close(humanFootPitchAt({ x: 0, y: 0.1, z: 0.1 }, 0), 45);
    close(humanFootPitchAt({ x: 0.1, y: 0.1, z: 0 }, 90), 45);
  });

  test("reads a level toe as zero and a lowered one as negative", (): void => {
    close(humanFootPitchAt({ x: 0, y: 0, z: 0.2 }, 0), 0);
    close(humanFootPitchAt({ x: 0, y: -0.1, z: 0.1 }, 0), -45);
  });

  test("ignores the toe's sideways offset from the heading", (): void => {
    close(
      humanFootPitchAt({ x: 0.3, y: 0.1, z: 0.1 }, 0),
      humanFootPitchAt({ x: 0, y: 0.1, z: 0.1 }, 0),
    );
  });
});
