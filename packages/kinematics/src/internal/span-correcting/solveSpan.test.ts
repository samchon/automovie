import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { poseTarget } from "../target-solving/poseTarget";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { halveSpan } from "./halveSpan";
import { joinSpan } from "./joinSpan";
import { solveSpan } from "./solveSpan";

function makeFixture(): { readonly timed: ITimed; readonly movement: IMovement } {
  const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING,
    id: "solve-span-guard",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  });
  const life = { start: 0, end: 2 };
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
    body,
    interval: life,
    holder: -1,
    place: standCurve("place", [body === 0 ? 0 : 5, 0, 0], life),
    attitude: standCurve("attitude", [0, 0, 0, 1], life),
    coordinates: [],
    still: new Float64Array(0),
  }));
  const movement: IMovement = {
    stated: pieces,
    pieces,
    added: {
      statements: [],
      seconds: timed.schedule.seconds,
      below: [],
      follows: [],
      pieces: [],
      parts: [],
      tolerances: [],
      frames: [],
      findings: [],
    },
    led: [],
    taken: [],
    corrections: [],
    runs: [],
    raised: [],
    moved: [],
    masses: [],
    outside: { bodies: [], influences: { forces: [], pushes: [] }, loads: [] },
    slips: [],
  };
  return { timed, movement };
}

function makeCachedWork(seconds: readonly number[], getterCounter: { reads: number }): ISpanWork {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0, end: 2 },
    violated: { start: 0, end: 2 },
    violations: new Int32Array(0),
    statements: new Int32Array(0),
    worst: 1,
    seconds: Float64Array.from(seconds),
    price: 1,
    unknowns: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
  };
  const knots: ISolvedKnot[] = seconds.map((t) => {
    const knot: ISolvedKnot = {
      second: t,
      pose: {
        bodies: [
          {
            body: 0,
            root: TRIAL_ORIGIN,
            values: new Float64Array(0),
            velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
            rates: new Float64Array(0),
          },
        ],
      },
      asked: [],
      parts: [],
    };
    Object.defineProperty(knot, "second", {
      enumerable: true,
      get: () => {
        ++getterCounter.reads;
        return t;
      },
    });
    return knot;
  });
  return {
    span,
    between: [],
    knots,
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: [],
  };
}

describe("solveSpan knot-reuse and O(N) lookup guards", (): void => {
  test("later splits keep a repaired joint path only through the same uninterrupted hold", (): void => {
    const open = { type: "open" } as const;
    for (const until of ["middle", "end"]) {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "guide", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
          {
            type: "relation", id: "plane", meet: "frames",
            a: { type: "world" }, b: onBody("arm", "tip"),
            during: spanOf(atMoment("begin"), atMoment(until)),
            hold: { x: open, y: { type: "held", value: 0 }, z: open, turnX: open, turnY: open, turnZ: open },
          },
        ],
      });
      const initial = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const plane = timed.staging.statements.findIndex((one) => one.statement.id === "plane");
      const interval = { start: 0, end: 2 };
      const span: IAutoMovieResolvedSpan = {
        interval, violated: interval, violations: new Int32Array(0),
        statements: Int32Array.of(plane), worst: 1, seconds: Float64Array.of(0, 2), price: 1,
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      };
      const knots: ISolvedKnot[] = [0, 1, 2].map((second) => ({
        second, asked: [], parts: [],
        pose: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(second === 1 ? 20 : 0),
          rates: Float64Array.of(0), velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      }));
      const prior = joinSpan(timed, span, initial.pieces, knots, initial);
      const limit = {
        of: { type: "limit", body: "arm", part: "h0", field: "range", limit: { value: 20, unit: "deg" } },
        statement: -1, bodies: Int32Array.of(0), interval, worst: 1, remains: { value: 2, unit: "deg" },
      } as const;
      const miss = {
        ...limit, statement: plane,
        of: { type: "statement", statement: timed.staging.statements[plane]!.address },
      } as const;
      for (const repair of [false, true]) {
        const first = halveSpan({
          span, ...prior, knots: [knots[0]!, knots[2]!], between: [], halved: [], under: [],
        }, [repair ? limit : miss], ["arm"]).work;
        const next = halveSpan({ ...first, knots }, [{ ...miss, worst: 0.5 }], ["arm"]).work;
        for (const same of [false, true]) {
          const result = acceptStaged(solveSpan(timed, initial, same ? next : { ...next, under: null }, []));
          assert.deepEqual(result.knots.map(({ second }) => second), [0, 0.5, 1, 2]);
          assert.equal(result.knots.filter((one) => !knots.includes(one)).length, same ? 1 : 4, "new solves");
          assert.deepEqual(result.findings, []);
          const middle: ISolvedKnot = result.knots[1]!;
          // Halfway up the zero-slope cubic from 0 to 20 the hinge is at 10 degrees.
          const expected: number = same && repair && until === "end" ? 10 : 0;
          near(middle.pose.bodies[0]!.values[0]!, expected, 1e-9, "interior reference");
          if (same) assert.equal(result.knots[2], knots[1]);
        }
      }
    }
  });

  test("a reused target keeps the tip on its mark when small joint turns add up", (): void => {
    const arm = createReachRig("arm", ["y", "y"], 1, 0);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "reach",
      end: atMoment("end"),
      bodies: [placeBody("arm", arm, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        goalOnPlace("mark", atMoment("end"), onBody("arm", "tip"), { x: 0, y: 0, z: 2 }),
      ],
    });
    const first = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const mark = timed.staging.statements.findIndex((one) => one.statement.id === "mark");
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const target = acceptStaged(poseTarget(
      timed, first, { second: 2, statements: [mark], open, roots: [] }, [], [], [],
    ))!;
    const work: ISpanWork = {
      span: {
        interval: { start: 0, end: 2 }, violated: { start: 2, end: 2 },
        violations: new Int32Array(0), statements: Int32Array.of(mark),
        worst: 2, seconds: Float64Array.of(2), price: 1, unknowns: open,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    // A quarter degree is within the angle tolerance. Over two links the
    // two turns move the tip by more than a centimetre.
    for (const angle of [0, 0.25, -0.25]) {
      const pieces = first.pieces.map((one) => ({
        ...one, still: Float64Array.of(angle, angle), coordinates: [null, null],
      }));
      for (const locked of [false, true]) {
        const locks = locked ? [{
          statement: mark, body: 0, coordinate: 0, interval: work.span.interval, value: angle, rate: 0,
        }] : [];
        const result = acceptStaged(solveSpan(timed, { ...first, pieces, locks }, work, [target]));
        const knot = result.knots[0]!;
        const tip = acceptStaged(placeFramesIn({
          passes: timed.passes, staging: timed.staging, pose: knot.pose,
          frames: timed.staging.statements[mark]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0),
          relations: [],
        }))[0]!.at.position;
        near(tip.x, 0, TRIAL_SETTING.tolerance.distance, "reach along x");
        near(tip.z, 2, TRIAL_SETTING.tolerance.distance, "reach along z");
        if (locked) assert.equal(knot.pose.bodies[0]!.values[0], angle);
        assert.equal(knot.parts === target.knot.parts, !locked || angle === 0);
      }
    }
  });

  test("a kept direction reads the changed opening even when the closing pose is unchanged", (): void => {
    const block = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING,
      id: "remember",
      end: atMoment("end"),
      bodies: [placeBody("moving", block), placeBody("other", block)],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        {
          type: "relation", id: "align", meet: "frames", a: { type: "world" }, b: onBody("moving"),
          during: spanOf(atMoment("begin")),
          hold: { x: { type: "kept", at: atMoment("begin") }, turnY: { type: "open" } },
        },
      ],
    });
    const first: IMovement = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const relation: number = timed.staging.statements.findIndex((one) => one.statement.id === "align");
    const open = [{ body: 0, root: true, coordinates: new Int32Array(0) }];
    const at = (second: number, prior: readonly ISolvedKnot[]) => acceptStaged(poseTarget(
      timed, first, { second, statements: [relation], open, roots: [0] }, [], prior, [],
    ))!;
    const start = at(0, []);
    const end = at(2, [start.knot]);
    const work: ISpanWork = {
      span: {
        interval: { start: 0, end: 2 }, violated: { start: 2, end: 2 },
        violations: new Int32Array(0), statements: Int32Array.of(relation),
        worst: 2, seconds: Float64Array.of(2), price: 1, unknowns: open,
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    };
    for (const offset of [0, 0.5, -0.25]) {
      // The other body also moves, but the relation never reads it.
      const pieces: readonly IAutoMovieResolvedPieces[] = first.pieces.map((one) => ({
        ...one,
        place: lineCurve("place", 0, 2, [one.body === 0 ? offset : 3, 0, 0], [0, 0, 0]),
      }));
      const fixed: ISpanWork = acceptStaged(solveSpan(timed, { ...first, pieces }, work, [start, end]));
      const closing: ISolvedKnot = fixed.knots[0]!;
      const placed = closing.pose.bodies.find((one) => one.body === 0)!;
      near(placed.root.position.x, offset, TRIAL_SETTING.tolerance.distance, "kept world x");
      assert.equal(closing.parts === end.knot.parts, offset === 0, "reuse only the same input");
      assert.deepEqual(fixed.findings, []);
    }
  });

  test("indexes cached knots in O(N) across 32 vs 64 seconds and ignores unrelated body corrections", (): void => {
    const { timed, movement } = makeFixture();
    const runCount = (n: number): number => {
      const seconds: number[] = Array.from({ length: n }, (_, i) => (2 * i) / (n - 1));
      const counter = { reads: 0 };
      const work: ISpanWork = makeCachedWork(seconds, counter);
      // Add an unrelated correction on body 1: body 0's span must still hit `isSame === true` with 0 re-solves!
      const unrelatedCorr: IAutoMovieResolvedPieces = {
        body: 1,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: standCurve("place", [0.1, 0, 0], { start: 0, end: 2 }),
        attitude: null,
        coordinates: [],
        still: new Float64Array(0),
      };
      const res = solveSpan(
        timed,
        { ...movement, corrections: [unrelatedCorr] },
        work,
        [],
      );
      assert.equal(res.success, true);
      assert.equal(res.value.under?.length, 0, "unrelated body 1 correction must not enter body 0's under list");
      assert.equal(res.value.knots.length, n);
      return counter.reads;
    };

    const reads32: number = runCount(32);
    const reads64: number = runCount(64);
    assert.ok(reads32 > 0);
    // Linear O(N) Map lookup: 64 cached knots must take <= 2x + constant reads of 32 (never O(N^2) ~4x!).
    assert.ok(
      reads64 <= 2 * reads32 + 16,
      `known knot lookup regressed to O(N^2): reads(32)=${reads32}, reads(64)=${reads64}`,
    );
  });
});
