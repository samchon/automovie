import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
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

  test("rejects oversampled raw loft sketches denser than detail so coarsened DC avoids vertex bloat", () => {
    // 48-column slender digit (`r = 4`, circumference `25.1`, `colStep = 0.52 < detail = 1.5`)
    // and densely ringed limb (`ringStep = 0.8 < detail = 2.0`) must never certify as clear runs.
    const denseColSolid: ILoftSolid = prepareLoftSolid({
      detail: 1.5,
      rows: Array.from({ length: 16 }, (_, i) => {
        const y: number = -22 + 3 * i;
        return Array.from({ length: 48 }, (_, j): AutoMovieVector3Tuple => {
          const t: number = (2 * Math.PI * j) / 48;
          return [20 + 4 * cosBinary64(t), y, 4 * sinBinary64(t)];
        });
      }),
      start: [20, -26, 0],
      end: [20, 27, 0],
    });
    const denseColPart: ILoftComposition.IPart = makePart("digit", denseColSolid);
    assert.equal(findClearLoftRuns(denseColPart, [denseColPart], false, 1.5).length, 0);

    const denseRingSolid: ILoftSolid = prepareLoftSolid({
      detail: 2.0,
      rows: Array.from({ length: 40 }, (_, i) => {
        const y: number = -16 + 0.8 * i;
        return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
          const t: number = (2 * Math.PI * j) / 16;
          return [30 + 8 * cosBinary64(t), y, 8 * sinBinary64(t)];
        });
      }),
      start: [30, -24, 0],
      end: [30, 24, 0],
    });
    const denseRingPart: ILoftComposition.IPart = makePart("limb", denseRingSolid);
    assert.equal(findClearLoftRuns(denseRingPart, [denseRingPart], false, 2.0).length, 0);

    // Nonuniformly compressed rings (sparse ends hiding dense middle rings `bandStep = 0.4 < 0.5 * detail`)
    // and large-radius smooth shafts (`R = 55, detail = 3.0`, where DC coarsens to `4 * detail = 12`)
    // must both be rejected so raw-grid splicing cannot bloat vertex count.
    const nonuniformYs: number[] = [
      -30, -24, -18, -12, -6, -1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6, 6, 12, 18, 24, 30,
    ];
    const nonuniformSolid: ILoftSolid = prepareLoftSolid({
      detail: 1.5,
      rows: nonuniformYs.map((y) =>
        Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
          const t: number = (2 * Math.PI * j) / 12;
          return [25 + 4 * cosBinary64(t), y, 4 * sinBinary64(t)];
        }),
      ),
      start: [25, -34, 0],
      end: [25, 34, 0],
    });
    const nonuniformPart: ILoftComposition.IPart = makePart("nonuniform", nonuniformSolid);
    assert.equal(findClearLoftRuns(nonuniformPart, [nonuniformPart], false, 1.5).length, 0);

    const wideThighSolid: ILoftSolid = prepareLoftSolid({
      detail: 3.0,
      rows: Array.from({ length: 30 }, (_, i) => {
        const y: number = -120 + (240 * i) / 29;
        return Array.from({ length: 48 }, (_, j): AutoMovieVector3Tuple => {
          const t: number = (2 * Math.PI * j) / 48;
          return [80 + 55 * cosBinary64(t), y, 55 * sinBinary64(t)];
        });
      }),
      start: [80, -175, 0],
      end: [80, 175, 0],
    });
    const wideThighPart: ILoftComposition.IPart = makePart("thigh", wideThighSolid);
    assert.equal(findClearLoftRuns(wideThighPart, [wideThighPart], false, 3.0).length, 0);
  });

  test("certifies and splices tilted coarse off-plane limbs without splice-failed restarts", () => {
    // Tilted 35-degree coarse off-plane limb (`colStep >= detail`, `ringStep >= detail`, `folds = 0`)
    // joined to a midline trunk at the proximal end and a distal cap.
    const angle: number = (35 * Math.PI) / 180;
    const ca: number = cosBinary64(angle);
    const sa: number = sinBinary64(angle);
    const armSolid: ILoftSolid = prepareLoftSolid({
      detail: 1.5,
      rows: Array.from({ length: 18 }, (_, i) => {
        const y: number = -36 + (72 * i) / 17;
        const r: number = 3.8 - 0.5 * (i / 17);
        return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
          const t: number = (2 * Math.PI * j) / 12;
          return [r * cosBinary64(t), y, r * sinBinary64(t)];
        });
      }),
      start: [0, -40, 0],
      end: [0, 39.5, 0],
    });
    const shoulderFrame: ILoftFrame = {
      axes: [
        [ca, sa, 0],
        [-sa, ca, 0],
        [0, 0, 1],
      ],
      origin: [34, 0, 0],
    };
    const trunkSolid: ILoftSolid = ball([0, 29.5, 0], 14, 2.0);
    const distalCap: ILoftSolid = ball([55.5, -30.5, 0], 3.2, 1.5);
    const armLeft: ILoftComposition.IPart = makePart("arm", armSolid, { frame: shoulderFrame });
    const armRight: ILoftComposition.IPart = makePart("arm.right", armSolid, {
      frame: reflectLoftFrame(shoulderFrame),
    });
    const tree: ILoftComposition = {
      type: "union",
      radius: 4.5,
      children: [
        makePart("trunk", trunkSolid),
        { type: "union", radius: 3.0, children: [armLeft, makePart("cap", distalCap)] },
        {
          type: "union",
          radius: 3.0,
          children: [
            armRight,
            makePart("cap.right", distalCap, { frame: reflectLoftFrame(null) }),
          ],
        },
      ],
    };
    const mesh = contourLoftComposition(tree, true);
    assert.deepEqual(mesh.turned, { count: 0, at: null });
    assert.deepEqual(mesh.crumbs, { count: 0, at: null });
    assert.ok((mesh.contour?.clearRunsSpliced ?? 0) >= 1, JSON.stringify(mesh.contour));
    assert.deepEqual(mesh.contour?.restarts, []);
  });
});
