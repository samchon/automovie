import type {
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalPlaybackRecords } from "./preparePhysicalPlaybackRecords";
import { preparePhysicalPlaybackSegment } from "./preparePhysicalPlaybackSegment";

describe("preparePhysicalPlaybackRecords", () => {
  // Frames 0..5; the held run omits frames 2 and 3, which repeat frame 1.
  const runs: IAutoMoviePhysicalPlayback.IHeld[] = [
    { segment: 0, from: 1, to: 3 },
  ];
  const frameRecord: number[] = [0, 1, 1, 1, 2, 3];

  it("decodes each stored record once before sampling and none while sampling", () => {
    const view: CountedView = writeRecords(4);
    const read = preparePhysicalPlaybackRecords(
      view,
      0,
      13 * 8,
      6,
      4,
      runs,
      (step: number): boolean => step === 4,
      preparePhysicalPlaybackSegment(1),
    );
    assert.equal(view.reads, 13 * 4);
    const frames: number[] = [0, 1, 2, 3, 4, 5];
    const orders: number[][] = [
      frames,
      frames,
      [...frames].reverse(),
      [3, 0, 5, 1, 4, 2],
    ];
    for (const order of orders)
      for (const frame of order)
        for (const u of [0, 0.5, 0.25, 0]) read(frame, u);
    assert.equal(view.reads, 13 * 4);
  });

  it("reads stored, held and last frames as their record's exact bits", () => {
    const read = preparePhysicalPlaybackRecords(
      writeRecords(4),
      0,
      13 * 8,
      6,
      4,
      runs,
      (): boolean => false,
      preparePhysicalPlaybackSegment(1),
    );
    for (const [frame, index] of frameRecord.entries())
      assertBits(read(frame, 0), stateOf(index));
    // Inside a held run and at the last frame no interval follows; the run's
    // last frame 3 starts the stored interval to frame 4.
    assertBits(read(2, 0.5), stateOf(1));
    assertBits(read(5, 0.5), stateOf(3));
    assert.notEqual(read(3, 0.5).position.x, stateOf(1).position.x);
  });

  it("returns fresh output that a caller's change cannot reach", () => {
    const read = preparePhysicalPlaybackRecords(
      writeRecords(4),
      0,
      13 * 8,
      6,
      4,
      runs,
      (): boolean => false,
      preparePhysicalPlaybackSegment(1),
    );
    const first: IAutoMoviePhysicalSegmentState = read(2, 0);
    first.position.x = 99;
    first.rotation.w = 99;
    const second: IAutoMoviePhysicalSegmentState = read(3, 0);
    assertBits(second, stateOf(1));
    assert.notEqual(second.position, first.position);
  });

  it("reads a broken interval as the chord between its stored endpoints", () => {
    const read = preparePhysicalPlaybackRecords(
      writeRecords(4),
      0,
      13 * 8,
      6,
      4,
      runs,
      (step: number): boolean => step === 4,
      preparePhysicalPlaybackSegment(1),
    );
    // Frame 4 stores record 2 (x = 20) and frame 5 record 3 (x = 30).
    assert.equal(read(4, 0.5).position.x, 25);
    // Velocity y runs from 3 to 3.5 over the interval.
    assert.equal(read(4, 0.25).velocity.y, 3.125);
  });

  it("follows a stride wider than its record and a nonzero first byte", () => {
    const view: CountedView = writeRecords(4, 120, 16);
    const read = preparePhysicalPlaybackRecords(
      view,
      16,
      120,
      6,
      4,
      runs,
      (): boolean => false,
      preparePhysicalPlaybackSegment(1),
    );
    assertBits(read(4, 0), stateOf(2));
  });
});

/** A view that counts its Float64 loads. */
class CountedView extends DataView<ArrayBuffer> {
  public reads: number = 0;

  public override getFloat64(offset: number, littleEndian?: boolean): number {
    ++this.reads;
    return super.getFloat64(offset, littleEndian);
  }
}

/** The thirteen fields of record `index`, with a signed zero in each. */
function fieldsOf(index: number): number[] {
  return [
    index * 10,
    -0,
    index + 0.5,
    0,
    0,
    -0,
    1,
    index,
    index * 0.5 + 2,
    -0,
    0.125 * index,
    -0,
    index - 1,
  ];
}

function stateOf(index: number): IAutoMoviePhysicalSegmentState {
  const f: number[] = fieldsOf(index);
  return {
    position: { x: f[0]!, y: f[1]!, z: f[2]! },
    rotation: { x: f[3]!, y: f[4]!, z: f[5]!, w: f[6]! },
    velocity: { x: f[7]!, y: f[8]!, z: f[9]! },
    angularVelocity: { x: f[10]!, y: f[11]!, z: f[12]! },
  };
}

function writeRecords(
  count: number,
  stride: number = 13 * 8,
  first: number = 0,
): CountedView {
  const view: CountedView = new CountedView(
    new ArrayBuffer(first + count * stride),
  );
  for (let index: number = 0; index < count; index++)
    for (const [field, value] of fieldsOf(index).entries())
      view.setFloat64(first + index * stride + field * 8, value, true);
  return view;
}

function assertBits(
  actual: IAutoMoviePhysicalSegmentState,
  expected: IAutoMoviePhysicalSegmentState,
): void {
  for (const key of [
    "position",
    "rotation",
    "velocity",
    "angularVelocity",
  ] as const)
    for (const [axis, value] of Object.entries(expected[key])) {
      const record: Record<string, number> = { ...actual[key] };
      assert.ok(
        Object.is(record[axis], value),
        `${key}.${axis}`,
      );
    }
}
