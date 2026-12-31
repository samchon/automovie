import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";
import { stepRanks } from "./stepRanks";

const [BAR, TRUNK]: readonly [number, number] = [0.42, 0.5];

const jointOf = (id: string, parent: string, child: string, drop: number): IAutoMovieRigJoint => ({
  id,
  parent,
  child,
  frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -drop, z: 0 } },
  motion: {
    type: "axes",
    axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }],
  },
});

const RIG: IAutoMovieRig = {
  type: "rig",
  id: "stands",
  materials: [{ id: "skin", friction: 0.8 }],
  links: ["trunk", "thigh", "shank", "foot"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    jointOf("hip", "trunk", "thigh", 0),
    jointOf("knee", "thigh", "shank", BAR),
    jointOf("ankle", "shank", "foot", BAR),
  ],
  sites: [
    {
      id: "shoulder",
      material: "skin",
      surface: { type: "point" },
      on: { type: "link", id: "trunk", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: TRUNK, z: 0 } } },
    },
  ],
};

describe("AutoMovieKinematicsPoseSolve.bind reuse and work bounds", (): void => {
  test("a request pays for new pose trials and releases scratch on interruption", () => {
    const stated = stateBodies({ bodies: [{ rig: RIG }], statements: [] });
    const props = askPose(stated, { rounds: 0 });
    const expected = AutoMovieKinematicsPoseSolve.solve(props);
    const bound = AutoMovieKinematicsPoseSolve.bind({ kept: true });
    const calls: [string, number][] = [];
    let live = 0;
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        calls.push([resource, count]);
      },
      reserve(bytes) {
        calls.push(["reserve", bytes]);
        live += bytes;
        return () => {
          live -= bytes;
          calls.push(["release", bytes]);
        };
      },
    };
    for (const solve of [AutoMovieKinematicsPoseSolve.solve, bound]) {
      calls.length = 0;
      assert.deepEqual(solve(props, work), expected);
      assert.deepEqual(calls.slice(), [
        ["attempts", 1], ["operations", 1], ["reserve", 72],
        ["traversed", 16], ["traversed", 16], ["traversed", 16], ["release", 72],
      ]);
      assert.equal(live, 0);
    }
    calls.length = 0;
    assert.deepEqual(bound(props, {
      debit: () => assert.fail("a reused pose ran another trial"),
      reserve: () => assert.fail("a reused pose allocated trial scratch"),
    }), expected);
    assert.equal(calls.length, 0);
    const changed = { ...props, second: 0.5 };
    assert.throws(() => bound(changed, {
      ...work,
      debit(resource) {
        if (resource === "traversed") throw new Error("interrupted");
      },
    }), /interrupted/);
    assert.equal(live, 0);
    assert.deepEqual(bound(props), expected);

    const empty = askPose(stated, {
      rounds: 0,
      part: { unknowns: [], statements: new Int32Array(), after: new Int32Array() },
    });
    calls.length = 0;
    assert.deepEqual(bound(empty, work), AutoMovieKinematicsPoseSolve.solve(empty));
    assert.deepEqual(calls.slice(), [["attempts", 1], ["operations", 1]]);
    calls.length = 0;
    assert.deepEqual(bound(empty, work), AutoMovieKinematicsPoseSolve.solve(empty));
    assert.equal(calls.length, 0);

    const problem = stateProblem(props);
    const state = readState(problem, beginPose(problem));
    let reserved = 0;
    assert.throws(() => stepRanks({
      ...problem,
      work: {
        ...work,
        reserve(bytes) {
          if (++reserved === 2) throw new Error("refused upper bound");
          return work.reserve(bytes);
        },
      },
    }, state, 1, null), /refused upper bound/);
    assert.equal(live, 0);
    calls.length = 0;
    assert.deepEqual(stepRanks({ ...problem, work }, state, 1, null), stepRanks(problem, state, 1, null));
    assert.equal(live, 0);
    assert.ok(calls.some(([key]) => key === "reserve"));
    calls.length = 0;
    const keep = () => true;
    assert.deepEqual(stepRanks({ ...problem, work }, state, 1, keep), stepRanks(problem, state, 1, keep));
    assert.deepEqual(calls.slice(0, 2), [["reserve", 72], ["reserve", 72]]);
    assert.equal(live, 0);
  });

  test("reuses rig layout and last reading across warm, rate-only, reordered, edit and undo queries with cold positive control", (): void => {
    const lean: number = 5.4;
    const [whole, turn]: readonly [number, number] = [2 * BAR + TRUNK, (lean * Math.PI) / 180];
    const stated = stateBodies({
      bodies: [{ rig: RIG, place: { ...TRIAL_ORIGIN, position: { x: 0, y: 2 * BAR, z: 0 } } }],
      statements: [
        wishFrame({ id: "sole", rank: 100, of: onBody("stands", "foot"), hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
        wishFrame({
          id: "shoulder",
          rank: 100,
          of: onBody("stands", "shoulder"),
          hold: {
            y: whole * AutoMovieGeometryMath.cos(turn),
            z: whole * AutoMovieGeometryMath.sin(turn),
          },
        }),
      ],
      tolerance: { angle: 1 },
    });

    // Instrument the resolved rig's `rig.relations` getter locally (no global/prototype mutation)
    // to count exact `preparePoseRig` layout builds.
    let layoutBuilds = 0;
    const baseRig = stated.staging.bodies[0]!.rig;
    const trackedRig: IAutoMovieResolvedRig = {
      ...baseRig,
      rig: {
        ...baseRig.rig,
        get relations() {
          ++layoutBuilds;
          return baseRig.rig.relations;
        },
      },
    };
    const trackedStated: stateBodies.IStated = {
      ...stated,
      staging: {
        ...stated.staging,
        bodies: [{ ...stated.staging.bodies[0]!, rig: trackedRig }],
      },
    };

    const solver = AutoMovieKinematicsPoseSolve.bind({ kept: true });
    const baseProps = askPose(trackedStated, { rounds: 20 });

    // Cold solve: builds the rig layout exactly once and runs search rounds.
    const cold = acceptStaged(solver(baseProps));
    assert.equal(layoutBuilds, 1, "cold solve must build the pose rig layout once");
    assert.ok(cold.rounds > 0, "cold solve must actually run search rounds");

    let attempts = 0;
    let operations = 0;
    let live = 0;
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        if (resource === "attempts") attempts += count;
        if (resource === "operations") operations += count;
      },
      reserve(bytes) {
        live += bytes;
        return () => { live -= bytes; };
      },
    };
    assert.deepEqual(acceptStaged(solver(baseProps, work)), cold);
    assert.ok(attempts > 1 && operations > attempts);
    assert.equal(live, 0);

    // Warm repeat, local edit and undo reuse the cached rig layout (0 rebuilds).
    const warmRepeat = acceptStaged(solver(baseProps));
    assert.equal(layoutBuilds, 1, "warm repeat must not rebuild rig layout");
    assert.deepEqual(warmRepeat.pose, cold.pose);

    const editedGuess = {
      bodies: [
        {
          ...baseProps.near.bodies[0]!,
          values: Float64Array.of(0.1, -0.1, 0.1),
        },
      ],
    };
    const edited = acceptStaged(solver({ ...baseProps, guess: editedGuess }));
    assert.equal(layoutBuilds, 1, "local edit must reuse cached rig layout");

    const undone = acceptStaged(solver(baseProps));
    assert.equal(layoutBuilds, 1, "undo must reuse cached rig layout");
    assert.deepEqual(undone.pose, cold.pose);

    // Positive control: uncached `AutoMovieKinematicsPoseSolve.solve` MUST rebuild the rig layout
    // and run search rounds while matching exact parity on both baseline and edited guesses.
    const direct = acceptStaged(AutoMovieKinematicsPoseSolve.solve(baseProps));
    assert.equal(layoutBuilds, 2, "positive control: uncached solve must rebuild layout");
    assert.equal(direct.rounds, cold.rounds);
    assert.deepEqual(direct.pose, cold.pose);
    const directEdited = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...baseProps, guess: editedGuess }));
    assert.equal(layoutBuilds, 3);
    assert.deepEqual(edited.pose, directEdited.pose);
    assert.deepEqual(edited.answers, directEdited.answers);

    // Invalidation parity: changing staging identity or reach policy must match a fresh uncached solve.
    const altStaging = {
      ...baseProps.staging,
      staging: { ...baseProps.staging.staging, id: "stands-alt" },
    };
    const altBound = acceptStaged(solver({ ...baseProps, staging: altStaging }));
    const altFresh = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...baseProps, staging: altStaging }));
    assert.deepEqual(altBound.pose, altFresh.pose);
    assert.deepEqual(altBound.answers, altFresh.answers);
  });

  test("reuses last reading with zero search rounds and zero layout rebuilds on rate-only queries including active velocity targets", (): void => {
    const atMark = (z: number) => stateBodies({
      bodies: [{ rig: RIG, place: { ...TRIAL_ORIGIN, position: { x: 0, y: 2 * BAR, z: 0 } } }],
      statements: [
        wishFrame({
          id: "sole",
          rank: 100,
          of: onBody("stands", "foot"),
          hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 },
        }),
        {
          type: "goal",
          id: "shoulder",
          rank: 100,
          when: { type: "moment", at: atMoment("start") },
          aim: {
            type: "frame",
            in: TRIAL_WORLD,
            frame: onBody("stands", "shoulder"),
            hold: {
              y: { type: "held", value: 2 * BAR + TRUNK },
              z: { type: "held", value: z },
            },
            velocity: { linear: { x: 0, y: 0, z: 0.25 } },
          },
        },
      ],
      tolerance: { angle: 1 },
    });
    const stated = atMark(0);
    let layoutBuilds = 0;
    const baseRig = stated.staging.bodies[0]!.rig;
    const trackedRig: IAutoMovieResolvedRig = {
      ...baseRig,
      rig: {
        ...baseRig.rig,
        get relations() {
          ++layoutBuilds;
          return baseRig.rig.relations;
        },
      },
    };
    const trackedStated: stateBodies.IStated = {
      ...stated,
      staging: {
        ...stated.staging,
        bodies: [{ ...stated.staging.bodies[0]!, rig: trackedRig }],
      },
    };
    const solver = AutoMovieKinematicsPoseSolve.bind({ kept: true });
    const rawProps = askPose(trackedStated, { rounds: 20 });
    const zero = { x: 0, y: 0, z: 0 };
    const props = {
      ...rawProps,
      near: {
        bodies: [{
          ...rawProps.near.bodies[0]!,
          velocity: { linear: zero, angular: zero },
          rates: Float64Array.of(0, 0, 0),
        }],
      },
    };
    const first = acceptStaged(solver(props));
    assert.equal(layoutBuilds, 1);

    const rateProps = { ...props, guess: first.pose, rounds: 0 };
    const warm = acceptStaged(solver({ ...rateProps, passing: Int32Array.of(0, 1) }));
    assert.equal(layoutBuilds, 1, "rate-only query must reuse last reading without rebuilding layout");
    assert.equal(warm.rounds, 0);
    assert.deepEqual(warm.pose.bodies[0]!.values, first.pose.bodies[0]!.values);
    assert.ok(warm.pose.bodies[0]!.rates !== null, "rate-only query with velocity target must solve non-null rates");
    const reordered = acceptStaged(solver({ ...rateProps, passing: Int32Array.of(1, 0) }));
    assert.equal(layoutBuilds, 1, "reordered rate-only query must reuse last reading");
    assert.equal(reordered.rounds, 0);

    // Narrowed staging wrapper (fresh staging object sharing the same rig identity) must also reuse
    // the cached settled reading without rebuilding rig layouts, matching exact uncached parity.
    const clonedStaging: typeof rateProps.staging = {
      ...rateProps.staging,
      bodies: rateProps.staging.bodies.map((b) => ({ ...b })),
      statements: rateProps.staging.statements.map((s) => ({ ...s })),
    };
    const narrowedRate = acceptStaged(solver({ ...rateProps, staging: clonedStaging, passing: Int32Array.of(0) }));
    assert.equal(layoutBuilds, 1, "cloned narrowed staging must reuse cached reading and rig layout");
    assert.equal(narrowedRate.rounds, 0);

    // Positive controls: uncached solves rebuild layout and match exact parity.
    const directWarm = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...rateProps, passing: Int32Array.of(0, 1) }));
    assert.equal(layoutBuilds, 2, "positive control: uncached solve rebuilds layout");
    assert.deepEqual(warm.pose, directWarm.pose);
    assert.deepEqual(warm.answers, directWarm.answers);
    const directReordered = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...rateProps, passing: Int32Array.of(1, 0) }));
    assert.deepEqual(reordered.pose, directReordered.pose);
    const directNarrowed = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...rateProps, staging: clonedStaging, passing: Int32Array.of(0) }));
    assert.deepEqual(narrowedRate.pose, directNarrowed.pose);
    assert.deepEqual(narrowedRate.answers, directNarrowed.answers);

    // Keep the rig and the statement numbers. Only the requested shoulder
    // mark changes. Undo must restore all the original rows and findings.
    const shifted = atMark(0.1);
    const changed = {
      ...rateProps,
      staging: { ...clonedStaging, statements: shifted.staging.statements },
    };
    const original = AutoMovieKinematicsPoseSolve.solve(rateProps);
    const edited = AutoMovieKinematicsPoseSolve.solve(changed);
    assert.notDeepEqual(edited, original);
    assert.deepEqual(solver(changed), edited);
    assert.deepEqual(solver(rateProps), original);
  });
});
