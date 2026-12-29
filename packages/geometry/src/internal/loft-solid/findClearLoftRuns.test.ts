import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { findClearLoftRuns } from "./findClearLoftRuns";
import { placeBeyondLoft } from "./placeBeyondLoft";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { reflectLoftFrame } from "./reflectLoftFrame";

function cylinder(
  cx: number,
  radius: number,
  yMin: number,
  yMax: number,
  sketches: number,
  detail: number,
): ILoftSolid {
  const rows: AutoMovieVector3Tuple[][] = Array.from({ length: sketches }, (_, i) => {
    const y: number = yMin + ((yMax - yMin) * i) / (sketches - 1);
    return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
      const a: number = (Math.PI * j) / 6;
      return [cx + radius * cosBinary64(a), y, radius * sinBinary64(a)];
    });
  });
  return prepareLoftSolid({
    detail,
    rows,
    start: [cx, yMin - radius, 0],
    end: [cx, yMax + radius, 0],
  });
}

function ball(
  [x, y, z]: AutoMovieVector3Tuple,
  radius: number,
  detail: number,
): ILoftSolid {
  return prepareLoftSolid({
    detail,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = (Math.PI * i) / 8;
      const wide: number = radius * sinBinary64(level);
      return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
        const a: number = (Math.PI * j) / 6;
        return [x + wide * cosBinary64(a), y - radius * cosBinary64(level), z + wide * sinBinary64(a)];
      });
    }),
    start: [x, y - radius, 0],
    end: [x, y + radius, 0],
  });
}

function makePart(
  name: string,
  solid: ILoftSolid,
  extra?: Partial<ILoftComposition.IPart>,
): ILoftComposition.IPart {
  return {
    type: "part",
    name,
    solid,
    frame: null,
    root: 0,
    middle: placeBeyondLoft(solid),
    ...extra,
  };
}

describe("findClearLoftRuns", () => {
  test("certifies the clear middle of an elongated tube joined at both ends and skips only strictly interior cells", () => {
    const limb: ILoftComposition.IPart = makePart(
      "limb",
      cylinder(15, 2.5, -20, 20, 14, 1.0),
    );
    const topCap: ILoftComposition.IPart = makePart(
      "top",
      ball([15, 21, 0], 4, 1.0),
    );
    const botCap: ILoftComposition.IPart = makePart(
      "bot",
      ball([15, -21, 0], 4, 1.0),
    );
    const tree: ILoftComposition = {
      type: "union",
      radius: 1.5,
      children: [limb, topCap, botCap],
    };
    const runs = findClearLoftRuns(tree, [limb, topCap, botCap], false, 1.0);
    assert.equal(runs.length, 1);
    const run = runs[0]!;
    assert.equal(run.owner, 0);
    assert.ok(run.rCoreStart >= run.rStart + 3);
    assert.ok(run.rCoreEnd <= run.rEnd - 3);
    assert.ok(run.rCoreEnd - run.rCoreStart + 1 >= 4);
    // Mid-tube surface cell is certified skippable; cells near either join stay unskipped.
    assert.equal(run.canSkipCell(17.5, 0, 0, 1.0, 1.0), true);
    assert.equal(run.canSkipCell(17.5, 19, 0, 1.0, 1.0), false);
    assert.equal(run.canSkipCell(17.5, -19, 0, 1.0, 1.0), false);
  });

  test("rejects runs crossing the mirror plane, touched by a cutter, carrying partial holds or folds, or too short", () => {
    // 1. Midline cylinder crosses x = 0 in symmetric mode -> zero clear runs.
    const midline: ILoftComposition.IPart = makePart(
      "midline",
      cylinder(0, 2.5, -20, 20, 14, 1.0),
    );
    assert.equal(findClearLoftRuns(midline, [midline], true, 1.0).length, 0);

    // 2. Off-plane cylinder with a cutter touching the middle splits/eliminates that band.
    const limb: ILoftComposition.IPart = makePart(
      "limb",
      cylinder(15, 2.5, -20, 20, 14, 1.0),
    );
    const cutter: ILoftComposition.IPart = makePart(
      "cut",
      ball([17.5, 0, 0], 3, 1.0),
    );
    const cutTree: ILoftComposition = {
      type: "difference",
      radius: 1.0,
      children: [limb, cutter],
    };
    const cutRuns = findClearLoftRuns(cutTree, [limb, cutter], false, 1.0);
    for (const r of cutRuns) {
      assert.equal(r.canSkipCell(17.5, 0, 0, 1.0, 1.0), false);
    }

    // 3. Partial share (holds < 1) or nonzero fold across the tube rejects clear runs.
    const vertexCount: number = limb.solid.positions.length / 3;
    const partialHold: ILoftComposition.IPart = makePart("limb", limb.solid, {
      holds: new Float64Array(vertexCount).fill(0.5),
    });
    assert.equal(findClearLoftRuns(partialHold, [partialHold], false, 1.0).length, 0);

    const folded: ILoftComposition.IPart = makePart("limb", limb.solid, {
      folds: new Float64Array(vertexCount).fill(0.25),
    });
    assert.equal(findClearLoftRuns(folded, [folded], false, 1.0).length, 0);

    // 4. Reflected negative-x twin in symmetric mode is excluded (only positive half runs).
    const negTwin: ILoftComposition.IPart = {
      ...limb,
      name: "limb.right",
      frame: reflectLoftFrame(null),
    };
    const symTree: ILoftComposition = {
      type: "union",
      radius: 1.0,
      children: [limb, negTwin],
    };
    const symRuns = findClearLoftRuns(symTree, [limb, negTwin], true, 1.0);
    assert.equal(symRuns.length, 1);
    assert.equal(symRuns[0]!.owner, 0);

    // 5. Repeated identical IPart reference (with `middle` already populated) is treated as
    //    two distinct occurrences so overlapping duplicates cannot pass as a clear single-part run.
    const dupTree: ILoftComposition = {
      type: "union",
      radius: 1.0,
      children: [limb, limb],
    };
    assert.equal(findClearLoftRuns(dupTree, [limb, limb], false, 1.0).length, 0);
  });
});
