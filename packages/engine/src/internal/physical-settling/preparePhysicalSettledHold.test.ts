import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalSettledHold } from "./preparePhysicalSettledHold";

/** Found receipts that count their linear membership scans. */
class CountedReceipts extends Array<IAutoMovieContactReceipt> {
  public scans: number = 0;

  public override includes(
    receipt: IAutoMovieContactReceipt,
    from?: number,
  ): boolean {
    ++this.scans;
    return super.includes(receipt, from);
  }
}

/** A solver receipt between `a` and `b`, one sample long. */
function receipt(id: string, a: string, b: string): IAutoMovieContactReceipt {
  const side = (body: string): IAutoMovieContactReceipt.IA => ({
    body,
    bone: "hips",
    shape: "box",
    material: "wood",
  });
  return {
    id,
    source: "solver",
    start: 0,
    end: 0.5,
    a: side(a),
    b: side(b),
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    impulse: 1,
    separation: 0,
    compression: 0,
    samples: [
      {
        start: 0.25,
        end: 0.5,
        impulse: 1,
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        separation: 0,
        compression: 0,
      },
    ],
  };
}

const held: Record<string, IAutoMoviePhysicalSegmentState> = {
  hips: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  },
};

describe("preparePhysicalSettledHold", () => {
  test("keeps resting receipts in order and returns the found membership without scanning the found list", () => {
    const hold = preparePhysicalSettledHold({
      ids: ["rest", "moving"],
      settled: [held, undefined],
    });
    const active: IAutoMovieContactReceipt[] = [];
    const found: CountedReceipts = new CountedReceipts();
    for (let k: number = 0; k < 32; ++k) {
      const measured: IAutoMovieContactReceipt = receipt(`m${k}`, "moving", "floor");
      active.push(measured);
      found.push(measured);
      active.push(receipt(`r${k}`, "rest", "floor"));
      active.push(receipt(`w${k}`, "rest", "moving"));
    }
    const before: number = found.length;
    const members: ReadonlySet<IAutoMovieContactReceipt> = hold(active, found, 1);
    assert.equal(found.scans, 0);
    // Only receipts between resting sides are kept, appended in active order.
    assert.deepEqual(
      Array.from(found.slice(before), ({ id }) => id),
      Array.from({ length: 32 }, (_, k: number): string => `r${k}`),
    );
    assert.deepEqual(
      active.filter((r: IAutoMovieContactReceipt): boolean => members.has(r)).map(({ id }) => id),
      active.filter((r: IAutoMovieContactReceipt): boolean => !r.id.startsWith("w")).map(({ id }) => id),
    );
    // A kept receipt repeats its last sample at the step's second.
    const kept: IAutoMovieContactReceipt = found[before]!;
    assert.equal(kept.end, 1);
    assert.equal(kept.impulse, 2);
    assert.deepEqual(kept.samples!.at(-1)!.start, 1);
    assert.deepEqual(kept.samples!.at(-1)!.end, 1.25);
  });

  test("does not keep a receipt that is already found", () => {
    const hold = preparePhysicalSettledHold({ ids: ["rest"], settled: [held] });
    const r: IAutoMovieContactReceipt = receipt("r", "rest", "floor");
    const found: IAutoMovieContactReceipt[] = [r];
    const members: ReadonlySet<IAutoMovieContactReceipt> = hold([r], found, 1);
    assert.deepEqual(found, [r]);
    assert.equal(r.end, 0.5);
    assert.ok(members.has(r));
  });
});
