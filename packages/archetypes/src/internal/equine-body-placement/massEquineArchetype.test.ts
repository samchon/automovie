import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { massEquineArchetype } from "./massEquineArchetype";

describe("massEquineArchetype", (): void => {
  test("gives Jensen's 640 kg at his 1.72 m withers and 2.04 m girth", (): void => {
    assert.ok(nclose(massEquineArchetype(1.72, 2.04), 640, 1e-9));
  });

  test("scales with the girth squared and the withers height", (): void => {
    const base: number = massEquineArchetype(1.5, 1.8);
    assert.ok(nclose(massEquineArchetype(1.5, 3.6), 4 * base, 1e-9));
    assert.ok(nclose(massEquineArchetype(0.75, 1.8), base / 2, 1e-9));
  });
});
