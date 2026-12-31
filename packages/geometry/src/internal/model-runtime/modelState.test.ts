import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";

import { bendModel } from "./bendModel";
import { modelState } from "./modelState";
import { prepareCourseLine } from "./prepareCourseLine";
import { rangeFromRest } from "./rangeFromRest";
import { readCourseLine } from "./readCourseLine";

test("modelState preserves the sign of zero through rest, sparse drives and products", () => {
  const joints = ["lead", "gain", "reverse", "sum"].map((id) => ({
    id,
    axes: [{
      channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const,
      home: id === "gain" ? 1 : 0, range: null,
    }],
  }));
  const read = modelState({
    joints,
    laws: [
      { id: "reverse", reversible: true, terms: [{ type: "ratio", id: "lead", ratio: -2 }] },
      { id: "sum", reversible: false, terms: [
        { type: "ratio", id: "reverse", ratio: 1, times: "gain" },
        { type: "ratio", id: "lead", ratio: -1 },
      ] },
    ],
  });
  const rest = { lead: [0], gain: [1], reverse: [-0], sum: [-0] };
  assert.deepEqual(read({}), rest);
  assert.deepEqual(read({ lead: [0] }), rest);
  assert.deepEqual(read({ reverse: [-0] }), rest);
  assert.deepEqual(read({ gain: [-1] }), { ...rest, gain: [-1], sum: [0] });
  assert.deepEqual(read({ lead: [-0] }), { ...rest, lead: [-0], reverse: [0], sum: [0] });
  const findings: string[] = [];
  assert.deepEqual(read({ unknown: [1] }, (_, reason) => findings.push(reason)), rest);
  assert.deepEqual(findings, ["Invalid coordinates for unknown"]);
  assert.deepEqual(read({}), rest);
});

test("modelState avoids formatting diagnostic strings on in-range checks and resolves deep chains", (): void => {
  let channelReads: number = 0;
  const joints: Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[] = Array.from(
    { length: 10 },
    (_, i) => ({
      id: `j${i}`,
      axes: [
        {
          get channel(): string {
            ++channelReads;
            return "slide";
          },
          direction: { x: 1, y: 0, z: 0 },
          unit: "m" as const,
          range: [-1, 1] as readonly [number, number],
        },
      ],
    }),
  );
  const read = modelState({ joints });
  for (let k: number = 0; k < 40; ++k) {
    const out = read({ j0: [k / 40 - 0.5] });
    assert.equal(out.j0![0], k / 40 - 0.5);
  }
  // Old check() allocated `Coordinate outside travel on ${id}.${axis.channel}` on every in-range axis.
  assert.equal(channelReads, 0, `expected 0 channel reads on in-range states, got ${channelReads}`);

  // Out-of-range coordinates still report the exact reason once.
  const reasons: string[] = [];
  read({ j0: [2] }, (_segments, reason) => {
    reasons.push(reason);
  });
  assert.deepEqual(reasons, ["Coordinate outside travel on j0.slide"]);
});

test("modelState topologically orders deep chains and reports cycles cleanly", (): void => {
  const depth: number = 200;
  const joints = Array.from({ length: depth }, (_, i) => ({
    id: `j${i}`,
    axes: [{ channel: "c", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }],
  }));
  const laws = Array.from({ length: depth - 1 }, (_, i) => ({
    id: `j${i + 1}`,
    reversible: true,
    terms: [{ type: "ratio" as const, id: `j${i}`, ratio: 1 }],
  }));
  const read = modelState({ joints, laws });
  const state = read({ j0: [0.25] });
  assert.equal(state[`j${depth - 1}`]![0], 0.25);

  const cyclic = [
    { id: "j0", reversible: false, terms: [{ type: "ratio" as const, id: "j2", ratio: 1 }] },
    { id: "j1", reversible: false, terms: [{ type: "ratio" as const, id: "j0", ratio: 1 }] },
    { id: "j2", reversible: false, terms: [{ type: "ratio" as const, id: "j1", ratio: 1 }] },
  ];
  assert.throws(
    () => modelState({ joints: joints.slice(0, 3), laws: cyclic }),
    /Cyclic transmission through/,
  );
});

test("modelState evaluates repeating and one-way stated couplings accurately", (): void => {
  const joints = [
    { id: "lead", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "rep", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "pos", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "neg", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
  ];
  const statedRig: IAutoMovieModelProducts.IStatedRig = {
    couplings: [
      {
        type: "table",
        id: "c_rep",
        leader: { of: "lead" },
        follower: { of: "rep" },
        repeats: true,
        rows: [{ leader: 0, follower: 0 }, { leader: 0.5, follower: 1 }, { leader: 1, follower: 0 }],
      },
      {
        type: "table",
        id: "c_pos",
        leader: { of: "lead" },
        follower: { of: "pos" },
        oneWay: { toward: "greater" },
        rows: [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }],
      },
      {
        type: "table",
        id: "c_neg",
        leader: { of: "lead" },
        follower: { of: "neg" },
        oneWay: { toward: "smaller" },
        rows: [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }],
      },
    ],
  };
  const read = modelState({ joints, statedRig });
  const wrapped = read({ lead: [1.5] }, () => {});
  assert.ok(Math.abs(wrapped.rep![0]! - 1) <= 1e-12);
  assert.equal(wrapped.pos![0], 2);
  assert.equal(wrapped.neg![0], 0);
  const low = read({ lead: [-0.5] });
  assert.equal(low.pos![0], 0);
  assert.equal(low.neg![0], -1);
});

test("Align runtime model guards with the stated numeric preconditions", (): void => {
  // 1. Source guard check across the runtime files named in #8252:
  // no defensive Number.isFinite or negated relational comparisons !(a > b) on stated finite domains.
  const dir: string = __dirname;
  const files: readonly string[] = [
    "modelCourse.ts",
    "prepareFillRoom.ts",
    "bendModel.ts",
    "bendRate.ts",
    "cellCourse.ts",
    "matchFormingShape.ts",
    "mechanismRows.ts",
    "modelCouplings.ts",
    "prepareCourseLine.ts",
    "prepareFormBoundary.ts",
    "rangeFromRest.ts",
    "readCourseLine.ts",
    "statedPoseCouplings.ts",
  ];
  const negatedRelational: RegExp = /!\([^()\n]*(?:<=|>=|<|>)[^()\n]*\)/;
  const violations: string[] = [];
  for (const name of files) {
    const text: string = readFileSync(join(dir, name), "utf8");
    if (text.includes("Number.isFinite")) violations.push(`${name}: Number.isFinite`);
    const match: RegExpExecArray | null = negatedRelational.exec(text);
    if (match) violations.push(`${name}: ${match[0]}`);
  }
  assert.deepEqual(violations, [], `unexpected defensive numeric guards: ${violations.join("; ")}`);

  // 2. Independent behavior cases for zero, negatives, missing limits, and out-of-domain numbers.
  assert.throws(
    () => prepareCourseLine({ type: "path", pieces: [{ length: 0 }] }),
    /needs a length/,
  );
  assert.throws(
    () => prepareCourseLine({ type: "path", pieces: [{ length: -1 }] }),
    /needs a length/,
  );
  const line = prepareCourseLine({ type: "path", pieces: [{ length: 2 }] });
  assert.throws(() => readCourseLine(line, 0), /longer than 0 and shorter than the path/);
  assert.throws(() => readCourseLine(line, -0.5), /longer than 0 and shorter than the path/);
  assert.throws(() => readCourseLine(line, 2), /longer than 0 and shorter than the path/);
  assert.equal(readCourseLine(line, 0.5).length, 2);

  assert.throws(
    () =>
      rangeFromRest(
        { least: 10, most: -10 },
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      ),
    /is none/,
  );
  assert.throws(
    () =>
      rangeFromRest(
        { least: -10, most: 10 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 0, z: 0 },
      ),
    /needs directions beside it/,
  );

  // statedPoseCouplings (via modelState) ignores non-positive range.most and non-rising leader rows.
  const guardedJoints = [
    { id: "a", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
    { id: "b", axes: [{ channel: "x", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const, range: null }] },
  ];
  const guardedRead = modelState({
    joints: guardedJoints,
    statedRig: {
      couplings: [
        {
          type: "sum",
          id: "zero-most",
          range: { least: 0, most: 0 },
          terms: [
            { coordinate: { of: "a" }, factor: 1 },
            { coordinate: { of: "b" }, factor: -1 },
          ],
        },
        {
          type: "table",
          id: "non-rising",
          leader: { of: "b" },
          follower: { of: "a" },
          rows: [
            { leader: 1, follower: 0 },
            { leader: 1, follower: 1 },
          ],
        },
      ],
    },
  });
  assert.equal(guardedRead({ b: [1] }).a![0], 0);

  // bendModel rejects zero axis cleanly.
  assert.throws(
    () =>
      bendModel(
        { id: "b", part: "bar", longest: 0.5, halvings: 1, turn: 30, about: { x: 0, y: 0, z: 0 } },
        { type: "box", width: 0.1, height: 1, depth: 0.1 },
        [
          {
            frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
            geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 1, depth: 0.1 } },
            volume: 0.01,
            centroid: { x: 0, y: 0, z: 0 },
            unit: { x: 1, y: 1, z: 1 },
            inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        ],
      ),
    /bend axis must be independent/,
  );
});

test("modelState prunes untouched branches on sparse updates with O(active) law and range checks", (): void => {
  const activeChecksBySize: number[] = [];
  for (const branchCount of [32, 64]) {
    let rangeReads: number = 0;
    let armed: boolean = false;
    const joints: Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[] = [];
    const laws: {
      readonly id: string;
      readonly reversible: boolean;
      readonly terms: readonly {
        readonly type: "table";
        readonly id: string;
        readonly table: readonly { readonly leader: number; readonly follower: number }[];
      }[];
    }[] = [];
    for (let i: number = 0; i < branchCount; ++i) {
      joints.push(
        {
          id: `lead_${i}`,
          axes: [
            {
              channel: "x",
              direction: { x: 1, y: 0, z: 0 },
              unit: "m",
              get range(): readonly [number, number] {
                if (armed) ++rangeReads;
                return [-1, 1];
              },
            },
          ],
        },
        {
          id: `follow_${i}`,
          axes: [
            {
              channel: "x",
              direction: { x: 1, y: 0, z: 0 },
              unit: "m",
              get range(): readonly [number, number] {
                if (armed) ++rangeReads;
                return [-2, 2];
              },
            },
          ],
        },
      );
      laws.push({
        id: `follow_${i}`,
        reversible: true,
        terms: [
          {
            type: "table",
            id: `lead_${i}`,
            table: [
              { leader: -1, follower: -0.5 },
              { leader: 0, follower: 0.25 },
              { leader: 1, follower: 1 },
            ],
          },
        ],
      });
    }

    const read = modelState({ joints, laws });
    armed = true;

    // Empty input hits exact precomputed rest rows with zero travel range checks.
    rangeReads = 0;
    const restState = read({});
    assert.equal(rangeReads, 0, `expected 0 range reads on rest state for n=${branchCount}`);
    assert.equal(restState.follow_0![0], 0.25);
    assert.equal(restState[`follow_${branchCount - 1}`]![0], 0.25);

    // Single-branch edit touches only that branch's leader + follower (constant across N=32, 64).
    rangeReads = 0;
    const moved = read({ lead_0: [0.5] });
    const singleBranchReads: number = rangeReads;
    activeChecksBySize.push(singleBranchReads);
    assert.equal(moved.lead_0![0], 0.5);
    assert.equal(moved.follow_0![0], 0.625);
    assert.equal(moved.follow_1![0], 0.25);

    // Positive control: commanding 2 branches doubles active checks and preserves untouched branches.
    rangeReads = 0;
    const movedTwo = read({ lead_0: [0.5], lead_1: [-0.5] });
    assert.equal(rangeReads, singleBranchReads * 2);
    assert.equal(movedTwo.follow_0![0], 0.625);
    assert.equal(movedTwo.follow_1![0], -0.125);
    assert.equal(movedTwo.follow_2![0], 0.25);

    // Undo returns bit-exact rest state.
    const undone = read({ lead_0: [0] });
    assert.deepEqual(undone, restState);

    // Reversible backward out-of-range + interval clamp ordering matches fault contract.
    const faults: string[] = [];
    const bad = read({ follow_0: [3] }, (_segments, reason) => faults.push(reason));
    assert.deepEqual(faults, [
      "Coordinate outside travel on follow_0.x",
      "No transmission interval on lead_0",
    ]);
    assert.equal(bad.lead_0![0], 1);
    assert.equal(bad.follow_0![0], 1);
  }
  assert.equal(
    activeChecksBySize[0],
    activeChecksBySize[1],
    `expected O(1) active range checks between N=32 and N=64, got ${activeChecksBySize.join(",")}`,
  );
  assert.ok(activeChecksBySize[0]! <= 4, `expected <= 4 checks on 1 active branch, got ${activeChecksBySize[0]}`);
});
