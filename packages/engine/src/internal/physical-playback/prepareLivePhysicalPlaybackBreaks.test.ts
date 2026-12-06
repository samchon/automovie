import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLivePhysicalPlaybackBreaks } from "./prepareLivePhysicalPlaybackBreaks";

describe("prepareLivePhysicalPlaybackBreaks", () => {
  // At 10 Hz the contact 0.2..0.3 stamps the frames closing intervals 1 and
  // 2, and the impulse at 0.3 strikes its body's interval 3.
  it("breaks the contact's two bones and the struck body at their steps", () => {
    const live = prepareLivePhysicalPlaybackBreaks(
      [receipt(0.2, 0.3)],
      [{ body: "box", time: 0.3 }],
      10,
    );
    for (const [body, bone, expected] of [
      ["ball", "root", [false, true, true, false, false]],
      ["ball", "tip", [false, false, false, false, false]],
      ["floor", "floor", [false, true, true, false, false]],
      ["box", "side", [false, false, false, true, false]],
    ] as const)
      assert.deepEqual([0, 1, 2, 3, 4].map((step) => live(step)(body, bone)), expected);
  });

  it("reads receipts a running simulation appends after preparation", () => {
    const contacts: IAutoMovieContactReceipt[] = [receipt(0.2, 0.3)];
    const impulses: IAutoMoviePhysicalImpulseEvent[] = [];
    const live = prepareLivePhysicalPlaybackBreaks(contacts, impulses, 10);
    contacts.push(receipt(0.5, 0.5));
    impulses.push({ body: "ball", time: 0.7 });
    assert.equal(live(4)("ball", "root"), true);
    assert.equal(live(7)("ball", "tip"), true);
  });
});

function receipt(start: number, end: number): IAutoMovieContactReceipt {
  return {
    id: "ball-floor",
    source: "solver",
    start,
    end,
    a: { body: "ball", bone: "root", shape: "ball", material: "solid" },
    b: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    impulse: 0,
    separation: 0,
    compression: 0,
    samples: [],
  };
}
