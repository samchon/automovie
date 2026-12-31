import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleFrame } from "./settleFrame";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: STILL } as const;

describe("settleFrame", (): void => {
  test("backs off along the authored reach and keeps the grip at coincidence", (): void => {
    const report = AutoMovieGeometryRigReadingOperations.openReport();
    const reach = (x: number, z: number) => {
      const shift = { y: 1, along: { direction: { x, y: 0, z }, distance: -5 } };
      const result = settleFrame(report, [], { type: "offset", from: { type: "world" }, by: ORIGIN, shift }, () => null);
      assert.equal(result.type, "offset");
      return [result.shift?.x ?? 0, result.shift?.y, result.shift?.z ?? 0];
    };
    assert.deepEqual([reach(3, -4), reach(0, 0)], [[-3, 1, 4], [0, 1, 0]]);
    assert.deepEqual(report.errors, []);
  });

  test("recursively settles nested subframes of carried and aligned frames and reports nested findings", (): void => {
    const report = AutoMovieGeometryRigReadingOperations.openReport();
    const rangeOf = (): readonly [number, number] => [0, 10];
    const body: IAutoMovieFrameReference = { type: "body", body: "actor", frame: "hand" };
    const shifted: IAutoMovieFrameReference = {
      type: "offset",
      from: body,
      by: ORIGIN,
      shift: { x: { type: "range", coordinate: { body: "actor", of: "joint" }, share: 0.25 } },
      scatter: { seed: 1, distance: { x: 0.1, y: 0, z: 0 }, angle: { x: 0, y: 0, z: 0 } },
    };
    const baseFrame: IAutoMovieFrameReference = { type: "base", frame: { type: "body", body: "actor", frame: "root" } };

    const carried = settleFrame(
      report,
      ["frames", 0],
      { type: "carried", frame: shifted, from: baseFrame, to: { type: "world" } },
      rangeOf,
    );
    assert.equal(carried.type, "carried");
    assert.equal(carried.frame.type, "offset");
    assert.equal(carried.frame.shift?.x, 2.5);
    assert.equal(carried.from.type, "body");
    assert.equal(carried.to.type, "world");

    const aligned = settleFrame(
      report,
      ["frames", 1],
      { type: "aligned", place: baseFrame, attitude: shifted },
      rangeOf,
    );
    assert.equal(aligned.type, "aligned");
    assert.equal(aligned.place.type, "body");
    assert.equal(aligned.attitude.type, "offset");
    assert.equal(aligned.attitude.shift?.x, 2.5);

    assert.deepEqual(
      report.errors.map(({ kind, segments }: AutoMovieGeometryRigReadingOperations.IReadingFinding) => [kind, segments.join(".")]),
      [
        ["unsupported", "frames.0.frame.scatter"],
        ["unsupported", "frames.0.from"],
        ["unsupported", "frames.1.place"],
        ["unsupported", "frames.1.attitude.scatter"],
      ],
    );
  });
});
