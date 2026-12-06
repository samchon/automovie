import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { capacity } from "./capacity";
import { count } from "./count";
import { create } from "./create";
import { local } from "./local";
import { place } from "./place";
import { prepare } from "./prepare";
import { rear } from "./rear";

describe("human formation", () => {
  const formation: IAutoMovieMotionHumanFormation = {
    blocks: [
      {
        count: 3,
        layout: {
          kind: "line",
          ranks: 2,
          files: 2,
          spacing: { lateral: 2, depth: 3 },
        },
      },
      {
        count: 1,
        layout: { kind: "wedge", depth: 1, spacing: { lateral: 2, depth: 3 } },
        facing: 90,
        offset: { lateral: 3, depth: 4 },
      },
    ],
    frame: { kind: "fixed", at: { x: 10, y: 2, z: -1 }, heading: 0 },
  };

  test("counts authored members independently of the capacity of their layouts", () => {
    assert.equal(capacity(formation.blocks[0]!.layout), 4);
    assert.equal(
      capacity({ kind: "wedge", depth: 3, spacing: { lateral: 2, depth: 3 } }),
      9,
    );
    assert.equal(capacity({ kind: "arc", radius: 4, arcDegrees: 45 }), Infinity);
    assert.equal(count(formation), 4);
    assert.equal(create(formation), formation);

    assert.throws(() => create({ ...formation, blocks: [] }), {
      kind: "parameter",
      axis: "blocks",
    });
    assert.throws(
      () => create({ ...formation, blocks: [{ ...formation.blocks[0]!, count: 5 }] }),
      {
        kind: "parameter",
        axis: "blocks[0].count",
        feasible: { kind: "range", minimum: 1, maximum: 4, unit: "" },
      },
    );
  });

  test("reports block, rank and file without filling missing places in a short rank", () => {
    const lastInLine = local(formation, 2);
    assert.equal(lastInLine.block, 0);
    assert.equal(lastInLine.rank, 1);
    assert.equal(lastInLine.file, 0);
    assert.deepEqual(local(formation, 3), {
      lateral: 3, depth: 4, facing: 90, block: 1, rank: 0, file: 0,
    });
    assert.equal(rear(formation, 0), 1);
    assert.equal(rear(formation, 1), 0);
    assert.throws(() => local(formation, -1), RangeError);
    assert.throws(() => local(formation, 4), RangeError);
  });

  test("rotates lateral and depth offsets with the frame and adds the block facing", () => {
    const origin = { at: { x: 10, y: 2, z: -1 }, heading: 90 };
    const placed = place(origin, { lateral: 3, depth: 4 });
    assert.ok(Math.hypot(placed.x - 6, placed.y - 2, placed.z - 2) < 1e-12);

    const at = prepare(formation).slot(3)(7);
    assert.deepEqual(at, {
      at: { x: 7, y: 2, z: -5 }, heading: 90, block: 1, rank: 0, file: 0,
    });
  });

  test("includes the exact end time in a way sampled with uneven steps", () => {
    const path = prepare(formation).path(3);
    assert.deepEqual(path(2, 3, 0.75), [
      { time: 2, x: 7, y: 2, z: -5 },
      { time: 2.75, x: 7, y: 2, z: -5 },
      { time: 3, x: 7, y: 2, z: -5 },
    ]);
    assert.throws(() => path(3, 2), RangeError);
    assert.throws(() => path(2, 3, 0), RangeError);
  });

  test("assigns by position only when requested and rejects an excess of members", () => {
    const two: IAutoMovieMotionHumanFormation = {
      ...formation,
      blocks: [{ ...formation.blocks[0]!, count: 2 }],
    };
    const prepared = prepare(two);
    // Two files spaced two metres apart are centred on the fixed origin.
    const members = [{ x: 9, y: 100, z: -1 }, { x: 11, y: -100, z: -1 }];
    assert.deepEqual(prepared.assign(members, "order")(0), [0, 1]);
    assert.deepEqual(prepared.assign(members, "nearest")(0), [1, 0]);
    assert.throws(() => prepared.assign([...members, members[0]!], "nearest"), {
      axis: "members", value: 3,
    });
  });

  test("places a guide frame at the guide's requested second on the ground plane", () => {
    const prepared = prepare({ ...formation, frame: { kind: "guide", subject: "guide" } });
    assert.throws(() => prepared.frame(4), {
      kind: "participant", axis: "frame", value: "guide",
    });
    const frame = prepared.frame(4, (subject, time) => {
      assert.equal(subject, "guide");
      assert.equal(time, 4);
      return { position: { x: 3, y: 12, z: 5 }, yaw: -30 };
    });
    assert.deepEqual(frame, { at: { x: 3, y: 0, z: 5 }, heading: -30 });
  });
});
