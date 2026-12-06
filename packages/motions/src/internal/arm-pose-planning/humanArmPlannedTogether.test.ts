import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanArmPlannedTogether } from "./humanArmPlannedTogether";

function handover(): IAutoMovieMotionHumanActionContext.IHandover & { taken: () => number } {
  let n: number = 0;
  return { warm: [], last: [], next: (): number => n++, taken: (): number => n };
}

describe("humanArmPlannedTogether", () => {
  test("numbers its members from zero in the order they join", () => {
    const group = humanArmPlannedTogether();
    assert.deepEqual([group.nextMember(), group.nextMember(), group.nextMember()], [0, 1, 2]);
  });

  test("takes its place from the handover only where no ordinal is given", () => {
    const h = handover();
    assert.equal(humanArmPlannedTogether(h).ordinal, 0);
    assert.equal(humanArmPlannedTogether(h).ordinal, 1);
    assert.equal(humanArmPlannedTogether(h, undefined, undefined, 7).ordinal, 7);
    assert.equal(h.taken(), 2);
  });

  test("reads and writes the handover's own solutions", () => {
    const h = handover();
    const group = humanArmPlannedTogether(h);
    assert.equal(group.warm, h.warm);
    assert.equal(group.last, h.last);
  });

  test("hands nothing on without a handover, and states only a stretch that holds", () => {
    const group = humanArmPlannedTogether(undefined, false, 1.5);
    assert.equal("warm" in group || "last" in group || "ordinal" in group, false);
    assert.equal("stretches" in group, false);
    assert.equal(group.tempo, 1.5);
    assert.equal(humanArmPlannedTogether(undefined, true).stretches, true);
  });
});
