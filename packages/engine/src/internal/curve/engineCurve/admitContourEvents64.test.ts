import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitContourEvents64 } from "./admitContourEvents64";

const loop = { curve: {} as IAutoMovieContourLoft64.ISectionLoop["curve"], winding: 1 as const };
const sections: IAutoMovieContourLoft64.ISection[] = [
  { coordinateMm: 0, loops: [loop] },
  { coordinateMm: 10, loops: [loop, loop] },
];
const event: IAutoMovieContourLoft64.IEvent = {
  name: "split",
  coordinateMm: 5,
  beforeMm: 0,
  afterMm: 10,
  before: [0],
  after: [0, 1],
  kind: "saddle",
  regular: true,
  terminal: null,
};

function admit(events: IAutoMovieContourLoft64.IEvent[]) {
  return admitContourEvents64({ sections, events, chordToleranceMm: 1 });
}

describe("admitContourEvents64", () => {
  test("admits a well-formed event with copied incidence and terminal", () => {
    const terminal: [number, number, number] = [1, 2, 3];
    const result = admit([event, { ...event, name: "top", kind: "maximum", after: [], terminal }]);
    assert.deepEqual(result.unsupported, [undefined, undefined]);
    assert.deepEqual(result.events[0]!.after, [0, 1]);
    assert.deepEqual(result.events[1]!.terminal, [1, 2, 3]);
    assert.notEqual(result.events[1]!.terminal, terminal);
  });

  test("refuses globally a bracket that names no saved section", () => {
    assert.throws(() => admit([{ ...event, afterMm: 7 }]), /ordered saved sections/);
    assert.throws(() => admit([{ ...event, beforeMm: 10, afterMm: 0 }]), /ordered saved sections/);
  });

  test("quarantines locally each defective declaration", () => {
    const result = admit([
      { ...event, name: "twin" },
      { ...event, name: "twin" },
      { ...event, name: "out", coordinateMm: 10 },
      { ...event, name: "bad", before: [3], after: [1, 1] },
      { ...event, name: "bare", kind: "minimum" },
    ]);
    assert.match(result.unsupported[0]!, /conflicting owners/);
    assert.match(result.unsupported[1]!, /conflicting owners/);
    assert.match(result.unsupported[2]!, /does not lie inside its saved bracket/);
    assert.match(result.unsupported[3]!, /side 0 has an invalid local loop at slot 0/);
    assert.match(result.unsupported[3]!, /side 1 repeats local loop 1/);
    assert.deepEqual(result.events[3]!.after, [1]);
    assert.match(result.unsupported[4]!, /An extremum requires a dense generating terminal/);
  });

  test("refuses an event with no incident contour", () => {
    const result = admit([{ ...event, before: [], after: [] }]);
    assert.match(result.unsupported[0]!, /no usable incident contours/);
  });
});
