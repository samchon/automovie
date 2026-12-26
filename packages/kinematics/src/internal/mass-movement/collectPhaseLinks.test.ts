import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IRelationSide } from "./IRelationSide";
import { collectPhaseLinks } from "./collectPhaseLinks";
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
    transform: Reading.IDENTITY,
  };
  return {
    frame,
    body,
    link,
    site: -1,
    at: Reading.IDENTITY,
    place: Reading.IDENTITY,
    bodies: body >= 0 ? [body] : [],
    slides: false,
  };
}

describe("Post-V8 Rank #2 collectPhaseLinks and link-pruned preparePhasePlacing guards", (): void => {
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
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        makePieces(0, rig.coordinates.length, interval, -1),
      ];
      const sides: readonly (readonly [IRelationSide, IRelationSide])[] = [
        [fixedSide(-1, -1), fixedSide(0, chainDepth)],
      ];

      const phaseLinks = collectPhaseLinks(staging, pieces, interval, sides);
      assert.ok(phaseLinks !== undefined);
      assert.deepEqual([...phaseLinks.get(0)!], [chainDepth]);

      const observedWantLinks: (readonly number[] | undefined)[] = [];
      const origSweep = AutoMovieKinematicsTreeSweep.sweep.bind(
        AutoMovieKinematicsTreeSweep,
      );
      const spy = vi
        .spyOn(AutoMovieKinematicsTreeSweep, "sweep")
        .mockImplementation((req) => {
          observedWantLinks.push(
            req.want.links ? [...req.want.links] : undefined,
          );
          return origSweep(req);
        });

      try {
        const placingAt = preparePhasePlacing(
          "test",
          staging,
          pieces,
          true,
          phaseLinks,
        );
        const res = placingAt(interval, 0.5, true).now(0);
        assert.equal(res.success, true);
        assert.deepEqual(observedWantLinks, [[chainDepth]]);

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
      } finally {
        spy.mockRestore();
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
      transform: Reading.IDENTITY,
    };
    const hold2By1Frame1: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 1,
      link: 2,
      site: -1,
      transform: Reading.IDENTITY,
    };
    const hold1By0Frame0: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 1,
      link: 0,
      site: -1,
      transform: Reading.IDENTITY,
    };
    const hold1By0Frame1: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 1,
      site: -1,
      transform: Reading.IDENTITY,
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
