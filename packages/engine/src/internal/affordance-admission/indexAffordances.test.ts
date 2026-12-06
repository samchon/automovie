import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexAffordances } from "./indexAffordances";

const affordance = (id: string, kind: IAutoMovieAffordance["kind"], follows?: string): IAutoMovieAffordance => ({
  id,
  kind,
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
  ...(follows === undefined ? {} : { follows: { type: "ratio" as const, id: follows, ratio: 1 } }),
});

describe("indexAffordances", (): void => {
  test("indexes affordances by id, the later entry winning a repeat", (): void => {
    const a = affordance("a", "hinge");
    const b = affordance("b", "knob");
    const again = affordance("a", "slider");
    const index = indexAffordances([a, b, again]);
    assert.deepEqual([...index.keys()], ["a", "b"]);
    assert.strictEqual(index.get("a"), again);
  });
});
