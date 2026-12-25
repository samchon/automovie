import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanMark } from "./IHumanMark";
import { raiseHumanMark } from "./raiseHumanMark";

const MARK: Omit<IHumanMark, "tissue"> = { height: 0.2, bone: 60, radius: 50, layer: 10, half: 15 };

test("fat hides a bone and a muscle, and the narrow mark first", (): void => {
  for (const tissue of ["bone", "muscle"] as const) {
    const lift = (change: Partial<IHumanMark>): number => raiseHumanMark({ ...MARK, tissue, ...change });
    assert.ok(lift({ layer: 0 }) > lift({}) && lift({}) > lift({ layer: 20 }));
    assert.ok(lift({ half: 5 }) < lift({}));
  }
  assert.equal(raiseHumanMark({ ...MARK, tissue: "bone", layer: 0 }), 12);
  assert.equal(raiseHumanMark({ ...MARK, tissue: "muscle", layer: 0 }), 10);
});

test("a bone goes by its own breadth and not by the girth", (): void => {
  const bone: IHumanMark = { ...MARK, tissue: "bone" };
  assert.equal(raiseHumanMark({ ...bone, radius: 80 }), raiseHumanMark(bone));
  assert.ok(raiseHumanMark({ ...bone, bone: 70 }) > raiseHumanMark(bone));
});

test("fat lifts the skin and a fold never cuts deeper than the fat", (): void => {
  assert.equal(raiseHumanMark({ ...MARK, tissue: "fat" }), 2);
  assert.equal(raiseHumanMark({ ...MARK, tissue: "fold" }), -2);
  assert.equal(raiseHumanMark({ ...MARK, tissue: "fold", height: 3 }), -10);
  assert.ok(Math.abs(raiseHumanMark({ ...MARK, tissue: "fold", layer: 0 })) === 0);
});

test("a muscle under more fat than the limb is round does not turn inside out", (): void => {
  assert.equal(raiseHumanMark({ ...MARK, tissue: "muscle", radius: 5 }), 0);
});
