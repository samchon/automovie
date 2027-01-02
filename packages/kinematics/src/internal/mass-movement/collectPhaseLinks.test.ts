import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRelationSide } from "./IRelationSide";
import { collectPhaseLinks } from "./collectPhaseLinks";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { preparePhasePlacing } from "./preparePhasePlacing";

function constantCurve(values: readonly number[]): IAutoMovieStagedCurve {
  const width = values.length as 1 | 3 | 4;
  const coefficients: Float64Array = new Float64Array(4 * width);
  for (let c: number = 0; c < width; ++c) coefficients[4 * c] = values[c]!;
  return {
    kind: width === 1 ? "scalar" : width === 3 ? "place" : "attitude",
    width,
    times: Float64Array.of(0, 1),
    coefficients,
  };
}

/**
 * Build a resolved rig with one active chain of depth `chainDepth` (links 0..chainDepth)
 * plus `branchCount` irrelevant sibling branches off the root (links chainDepth+1..chainDepth+branchCount).
 */
function buildBranchedRig(
  id: string,
  chainDepth: number,
  branchCount: number,
): IAutoMovieResolvedRig {
  const links: {
    readonly id: string;
    readonly parent: number;
    readonly joint: number;
    readonly first: number;
    readonly count: number;
  }[] = [{ id: "root", parent: -1, joint: -1, first: -1, count: 0 }];
  const joints: {
    readonly id: string;
    readonly parent: string;
    readonly child: string;
    readonly frame: {
      readonly position: { readonly x: number; readonly y: number; readonly z: number };
      readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
    };
    readonly motion: {
      readonly type: "axes";
      readonly axes: readonly {
        readonly id: string;
        readonly motion: "turn";
        readonly direction: { readonly x: number; readonly y: number; readonly z: number };
        readonly range: readonly [number, number];
      }[];
    };
  }[] = [];
  const coordinates: {
    readonly of: string;
    readonly axis: string;
    readonly link: number;
    readonly unit: "deg";
    readonly least: number;
    readonly most: number;
  }[] = [];

  for (let i: number = 1; i <= chainDepth; ++i) {
    const parentIdx: number = i - 1;
    const jIdx: number = joints.length;
    links.push({
      id: `chain_${i}`,
      parent: parentIdx,
      joint: jIdx,
      first: jIdx,
      count: 1,
    });
    joints.push({
      id: `j_chain_${i}`,
      parent: links[parentIdx]!.id,
      child: `chain_${i}`,
      frame: {
        position: { x: 0, y: 0.2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      motion: {
        type: "axes",
        axes: [
          {
            id: "a",
            motion: "turn",
            direction: { x: 0, y: 0, z: 1 },
            range: [-90, 90],
          },
        ],
      },
    });
    coordinates.push({
      of: `j_chain_${i}`,
      axis: "a",
      link: i,
      unit: "deg",
      least: -90,
      most: 90,
    });
  }
  for (let b: number = 0; b < branchCount; ++b) {
    const linkIdx: number = 1 + chainDepth + b;
    const jIdx: number = joints.length;
    links.push({
      id: `branch_${b}`,
      parent: 0,
      joint: jIdx,
      first: jIdx,
      count: 1,
    });
    joints.push({
      id: `j_branch_${b}`,
      parent: "root",
      child: `branch_${b}`,
      frame: {
        position: { x: 0.5 + 0.05 * b, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      motion: {
        type: "axes",
        axes: [
          {
            id: "a",
            motion: "turn",
            direction: { x: 1, y: 0, z: 0 },
            range: [-90, 90],
          },
        ],
      },
    });
    coordinates.push({
      of: `j_branch_${b}`,
      axis: "a",
      link: linkIdx,
      unit: "deg",
      least: -90,
      most: 90,
    });
  }
  return {
    rig: {
      id,
      links: links.map((l) => ({ id: l.id, solids: [] })),
      joints,
    },
    links,
    coordinates,
    sites: [],
    carriers: [],
    ends: [],
    bounds: [],
  } as unknown as IAutoMovieResolvedRig;
}

function makePieces(
  body: number,
  coordCount: number,
  interval: IAutoMovieMotionInterval,
  holder: number,
  parted?: IAutoMovieResolvedPieces["parted"],
): IAutoMovieResolvedPieces {
  return {
    body,
    interval,
    holder,
    place: constantCurve([0, 0, 0]),
    attitude: constantCurve([0, 0, 0, 1]),
    still: new Float64Array(coordCount),
    coordinates: new Array<IAutoMovieStagedCurve | null>(coordCount).fill(null),
    ...(parted !== undefined ? { parted } : {}),
  };
}

function fixedSide(body: number, link: number): IRelationSide {
  const frame: IAutoMovieResolvedFrame = {
    type: "fixed",
    body,
    link,
    site: -1,
    transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
  };
  return {
    frame,
    body,
    link,
    site: -1,
    at: AutoMovieGeometryRigReadingOperations.IDENTITY,
    place: AutoMovieGeometryRigReadingOperations.IDENTITY,
    bodies: body >= 0 ? [body] : [],
    slides: false,
  };
}

describe("Post-V8 Rank #2 collectPhaseLinks and link-pruned preparePhasePlacing guards", (): void => {
  for (const count of [8, 16]) for (const detached of [false, true])
    test(`position only then velocities for ${count} coordinates, detached ${detached}`, () => {
      const interval = { start: 0, end: 1 };
      const rig = buildBranchedRig("read", count, 0);
      const staging = {
        staging: { tolerance: { distance: 1e-4, angle: 1e-2 } },
        bodies: [{ id: "read", rig, start: null, fixed: false, from: 0 }],
        statements: [],
      } as unknown as IAutoMovieResolvedStaging;
      // A value reads the linear coefficient once. Its derivative reads it again.
      let reads = 0;
      const watched = (...values: number[]): IAutoMovieStagedCurve => {
        const curve = constantCurve(values);
        curve.coefficients[1] = .25;
        return { ...curve, coefficients: new Proxy(curve.coefficients, {
          get(data, key) {
            if (typeof key === "string" && Number(key) % 4 === 1) ++reads;
            return Reflect.get(data, key, data);
          },
        }) };
      };
      const pieces = [{
        ...makePieces(0, count, interval, -1, detached
          ? [{ link: count, place: watched(0, 2, 1), attitude: watched(0, 0, 0, 1) }]
          : undefined),
        place: watched(1, 0, 0),
        attitude: watched(0, 0, 0, 2),
        coordinates: Array.from({ length: count }, () => watched(0)),
      }];
      const phase = preparePhasePlacing("test", staging, pieces, false, undefined, new Set([.5]));
      const width = count + 7 + (detached ? 7 : 0);
      const frame = phase(interval, .5).now(0);
      assert.ok(frame.success);
      assert.equal(frame.value.velocities, null);
      assert.equal(reads, width);
      const moving = phase(interval, .5, true).now(0);
      assert.ok(moving.success && moving.value.velocities);
      assert.equal(reads, 3 * width);
      assert.deepEqual(moving.value.frames, frame.value.frames);
      assert.equal(moving.value.velocities[0], .25);
      assert.equal(phase(interval, .5, true).now(0), moving);
      assert.equal(phase(interval, .5).now(0), moving);
      assert.equal(reads, 3 * width);
      assert.deepEqual(prepareBodyPlacing("test", staging, pieces, interval, .5).now(0), frame);
      assert.equal(reads, 4 * width);
      assert.deepEqual(prepareBodyPlacing("test", staging, pieces, interval, .5, true).now(0), moving);
      assert.equal(reads, 6 * width);
    });

  test("a translated arm inherits the rotating holder on both sides of a cut", () => {
    const rig = buildBranchedRig("held", 1, 0);
    let copies = 0;
    const frames = new Proxy([fixedSide(1, 0).frame, fixedSide(0, 0).frame], {
      get(list, key) {
        if (key === "slice") ++copies;
        return Reflect.get(list, key, list);
      },
    });
    const staging = {
      staging: { tolerance: { distance: 1e-4, angle: 1e-2 } },
      bodies: ["holder", "child"].map((id) => ({ id, rig, start: null, fixed: false, from: 0 })),
      statements: [{ statement: { type: "relation" }, frames }],
    } as unknown as IAutoMovieResolvedStaging;
    const left = { start: 0, end: .5 };
    const right = { start: .5, end: 1 };
    const attitude = constantCurve([0, 0, -.5, 2]);
    attitude.coefficients[9] = 1;
    const pieces = [
      { ...makePieces(0, 1, left, -1), place: constantCurve([1, 0, 0]), attitude },
      { ...makePieces(0, 1, right, -1), place: constantCurve([5, 0, 0]), attitude },
      { ...makePieces(1, 1, { start: 0, end: 1 }, 0), place: constantCurve([2, 0, 0]) },
    ];
    const phase = preparePhasePlacing("test", staging, pieces, false, undefined, new Set([.5]));
    for (const interval of [right, left, right]) {
      const now = phase(interval, .5, true).now(1);
      assert.ok(now.success && now.value.velocities);
      assert.equal(now.value.frames[0], interval === right ? 7 : 3);
      assert.ok(Math.abs(now.value.velocities[1]! - 2) < 1e-12);
      assert.ok(Math.abs(now.value.velocities[5]! - 180 / Math.PI) < 1e-12);
      assert.deepEqual(prepareBodyPlacing("test", staging, pieces, interval, .5, true).now(1), now);
    }
    assert.equal(copies, 0);
  });

  test("only prepared knots share moving sweeps beyond one placement", (): void => {
    const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };
    const rig = buildBranchedRig("moving", 2, 5);
    const staging = {
      staging: { tolerance: { distance: 1e-4, angle: 1e-2 } },
      bodies: [{ id: "moving", rig, start: null, fixed: false, from: 0 }],
      statements: [],
    } as unknown as IAutoMovieResolvedStaging;
    const pieces = [makePieces(0, rig.coordinates.length, interval, -1)];
    const at = preparePhasePlacing(
      "test", staging, pieces, true, undefined, new Set([0, 0.5, 1]),
    );
    const knot = at(interval, 0.5).now(0);
    assert.equal(knot.success, true);
    const probe = at(interval, 0.25);
    const first = probe.now(0);
    assert.equal(first.success, true);
    assert.equal(probe.now(0), first);
    for (let i: number = 1; i < 128; ++i) {
      const now = at(interval, i / 128).now(0);
      assert.equal(now.success, true);
      if (i === 32) {
        assert.notEqual(now, first);
        assert.deepEqual(now, first);
      }
    }
    assert.equal(at(interval, 0.5, true).now(0), knot);
    assert.notEqual(at({ start: 0, end: 0.5 }, 0.5).now(0), knot);
  });

  test("fixed chain with N and 2N irrelevant branches evaluates exact ancestor-union links per sweep", (): void => {
    const chainDepth: number = 3;
    const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };

    for (const branchCount of [16, 32]) {
      const rig = buildBranchedRig(`branched_${branchCount}`, chainDepth, branchCount);
      const staging = {
        staging: { tolerance: { distance: 1e-4, angle: 1e-2 } },
        bodies: [{ id: "body0", rig, start: null, fixed: false, from: 0 }],
        statements: [],
      } as unknown as IAutoMovieResolvedStaging;
      let curveReads: number = 0;
      const basePieces = makePieces(0, rig.coordinates.length, interval, -1);
      const watchedCoords = Array.from({ length: rig.coordinates.length }, (_, idx) => {
        const curve = constantCurve([idx * 0.5]);
        curve.coefficients[1] = 0.25;
        return {
          ...curve,
          coefficients: new Proxy(curve.coefficients, {
            get(data, key) {
              if (typeof key === "string" && Number(key) % 4 === 1) ++curveReads;
              return Reflect.get(data, key, data);
            },
          }),
        };
      });
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        { ...basePieces, coordinates: watchedCoords },
      ];
      const sides: readonly (readonly [IRelationSide, IRelationSide])[] = [
        [fixedSide(-1, -1), fixedSide(0, chainDepth)],
      ];

      const phaseLinks = collectPhaseLinks(staging, pieces, interval, sides);
      assert.ok(phaseLinks !== undefined);
      assert.deepEqual([...phaseLinks.get(0)!], [chainDepth]);

      const observedWantLinks: (readonly number[] | undefined)[] = [];
      // One selection per actual placement. Finite frame rows below tell which links it evaluated.
      class Requests extends Map<number, Int32Array | null> {
        public override get(body: number): Int32Array | null | undefined {
          const wanted = super.get(body);
          observedWantLinks.push(wanted ? [...wanted] : undefined);
          return wanted;
        }
      }
      const placingAt = preparePhasePlacing(
        "test",
        staging,
        pieces,
        true,
        new Requests(phaseLinks),
      );
      const res = placingAt(interval, 0.5, true).now(0);
      assert.equal(res.success, true);
      assert.deepEqual(observedWantLinks, [[chainDepth]]);
      // Only active ancestor chain coordinates are read (2 reads each for value + rate), invariant across N=16 and 2N=32 branches.
      assert.equal(curveReads, 2 * chainDepth);

      // A position-only probe can use the prepared path. Compare every
      // frame, including NaN holes, against the ordinary rated selection.
      let selections = 0;
      const target = new Proxy(Int32Array.of(chainDepth), {
        get(data, key) {
          if (key === "0") ++selections;
          return Reflect.get(data, key, data);
        },
      });
      const selected = new Map([[0, target]]);
      const probe = preparePhasePlacing("test", staging, pieces, false, selected);
      const initial = probe(interval, 0.5).now(0);
      assert.equal(initial.success, true);
      assert.deepEqual(initial.value.frames, res.value.frames);
      assert.equal(initial.value.velocities, null);
      initial.value.frames.fill(99);
      selections = 0;
      const replay = probe(interval, 0.5).now(0);
      assert.equal(replay.success, true);
      assert.deepEqual(replay.value.frames, res.value.frames);
      assert.ok(selections <= 1);
      // Keep the same leaf and skip its immediate parent for one reading.
      const leaf = rig.links[chainDepth]!;
      const parent = leaf.parent;
      Object.assign(leaf, { parent: chainDepth - 2 });
      try {
        const changed = probe(interval, 0.5).now(0);
        const rated = preparePhasePlacing("test", staging, pieces, true, selected)(interval, 0.5).now(0);
        assert.equal(changed.success, true);
        assert.equal(rated.success, true);
        assert.deepEqual(changed.value.frames, rated.value.frames);
        assert.ok(Number.isNaN(changed.value.frames[7 * parent]));
      } finally {
        Object.assign(leaf, { parent });
      }
      assert.deepEqual(probe(interval, 0.5).now(0), replay);
      // Change the leaf in place. The shorter chain must be selected
      // again, even though the array and the instant have not changed.
      target[0] = chainDepth - 1;
      selections = 0;
      const shorter = probe(interval, 0.5).now(0);
      assert.equal(shorter.success, true);
      assert.ok(selections > 1);
      const expected = preparePhasePlacing("test", staging, pieces, true, selected)(interval, 0.5).now(0);
      assert.equal(expected.success, true);
      assert.deepEqual(shorter.value.frames, expected.value.frames);
      assert.ok(Number.isNaN(shorter.value.frames[7 * chainDepth]));
      target[0] = chainDepth;
      assert.deepEqual(probe(interval, 0.5).now(0), replay);

      // Count evaluated (finite) links: must be strictly the 1 + chainDepth = 4 ancestor links,
      // invariant between N = 16 and 2N = 32 irrelevant branches!
      let evaluatedLinks: number = 0;
      for (let l: number = 0; l < rig.links.length; ++l) {
        const x: number = res.value.frames[7 * l]!;
        if (x > -Infinity && x < Infinity) ++evaluatedLinks;
      }
      assert.equal(
        evaluatedLinks,
        1 + chainDepth,
        `branchCount=${branchCount}: expected only ${1 + chainDepth} ancestor links evaluated, got ${evaluatedLinks}`,
      );
      // Verify pruned chain-tip frame & velocity match full sweep bit-for-bit.
      const fullRes = preparePhasePlacing("test", staging, pieces, true)(
        interval,
        0.5,
        true,
      ).now(0);
      assert.equal(fullRes.success, true);
      for (let l: number = 0; l <= chainDepth; ++l) {
        for (let k: number = 0; k < 7; ++k)
          assert.equal(
            res.value.frames[7 * l + k],
            fullRes.value.frames[7 * l + k],
          );
        for (let k: number = 0; k < 6; ++k)
          assert.equal(
            res.value.velocities![6 * l + k],
            fullRes.value.velocities![6 * l + k],
          );
      }
    }
  });

  test("preserves multi-holder chains, detached links, side boundaries, and falls back to full sweep for mass and delayed frames", (): void => {
    const rigA = buildBranchedRig("bodyA", 2, 8);
    const rigB = buildBranchedRig("bodyB", 2, 8);
    const rigC = buildBranchedRig("bodyC", 2, 8);
    const interval: IAutoMovieMotionInterval = { start: 1, end: 2 };

    // Multi-holder chain: body 2 held by body 1 link 2, body 1 held by body 0 link 1.
    // Side boundary piece on body 0 ending at interval.start = 1 carries detached link 5.
    const hold2By1Frame0: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 2,
      link: 0,
      site: -1,
      transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
    };
    const hold2By1Frame1: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 1,
      link: 2,
      site: -1,
      transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
    };
    const hold1By0Frame0: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 1,
      link: 0,
      site: -1,
      transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
    };
    const hold1By0Frame1: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 1,
      site: -1,
      transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
    };

    const staging = {
      staging: { tolerance: { distance: 1e-4, angle: 1e-2 } },
      bodies: [
        { id: "A", rig: rigA, start: null, fixed: false, from: 0 },
        { id: "B", rig: rigB, start: null, fixed: false, from: 0 },
        { id: "C", rig: rigC, start: null, fixed: false, from: 0 },
      ],
      statements: [
        { statement: { type: "relation" }, frames: [hold2By1Frame0, hold2By1Frame1] },
        { statement: { type: "relation" }, frames: [hold1By0Frame0, hold1By0Frame1] },
      ],
    } as unknown as IAutoMovieResolvedStaging;

    const pieces: readonly IAutoMovieResolvedPieces[] = [
      // Boundary piece touching interval.start = 1 with detached link 5 on body 0.
      makePieces(0, rigA.coordinates.length, { start: 0, end: 1 }, -1, [
        {
          link: 5,
          place: constantCurve([0, 0, 0]),
          attitude: constantCurve([0, 0, 0, 1]),
        },
      ]),
      makePieces(0, rigA.coordinates.length, interval, -1),
      makePieces(1, rigB.coordinates.length, interval, 1),
      makePieces(2, rigC.coordinates.length, interval, 0),
    ];

    // Relation reads only body 2 link 2: must transitively include body 1 link 2 and body 0 links {1, 5}.
    const links = collectPhaseLinks(staging, pieces, interval, [
      [fixedSide(-1, -1), fixedSide(2, 2)],
    ]);
    assert.ok(links !== undefined);
    assert.deepEqual([...links.get(2)!], [2]);
    assert.deepEqual([...links.get(1)!], [2]);
    assert.deepEqual([...links.get(0)!], [1, 5]);

    // Mass derived frame must fall back to full sweep (`undefined`).
    const massFrame: IAutoMovieResolvedFrame = {
      type: "derived",
      rule: { type: "mass" },
      of: [hold2By1Frame0],
      bodies: [2],
    } as unknown as IAutoMovieResolvedFrame;
    const massSide: IRelationSide = {
      ...fixedSide(2, 0),
      frame: massFrame,
      slides: true,
    };
    assert.equal(
      collectPhaseLinks(staging, pieces, interval, [[fixedSide(-1, -1), massSide]]),
      undefined,
      "mass derived frame must fall back to full sweep",
    );

    // Delayed derived frame must fall back to full sweep (`undefined`).
    const delayedFrame: IAutoMovieResolvedFrame = {
      type: "derived",
      rule: { type: "delayed", seconds: 0.1 },
      of: [hold2By1Frame0],
      bodies: [2],
    } as unknown as IAutoMovieResolvedFrame;
    const delayedSide: IRelationSide = {
      ...fixedSide(2, 0),
      frame: delayedFrame,
      slides: true,
    };
    assert.equal(
      collectPhaseLinks(staging, pieces, interval, [
        [fixedSide(-1, -1), delayedSide],
      ]),
      undefined,
      "delayed derived frame must fall back to full sweep",
    );
  });
});
