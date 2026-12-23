import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsSolveOrder } from "./AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("The pose of one moment", (): void => {
  /** Rest poses of all bodies at their declared starts, which stand in the world. */
  const rest = (staging: IAutoMovieResolvedStaging): IAutoMovieResolvedPose => ({
    bodies: staging.bodies.map((body, index) => {
      const { start } = body;
      const values = Float64Array.from(body.rig.coordinates, (one) => start?.values?.find((value) => value.of === one.of)?.value ?? one.rest);
      return { body: index, root: start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values, velocity: null, rates: null };
    }),
  });
  const partOf = (staging: IAutoMovieResolvedStaging, ids: readonly string[]): IAutoMovieResolvedPart => {
    const active = Int32Array.from(staging.statements.flatMap((one, index) => (ids.includes(one.address.path.at(-1) ?? "") ? [index] : [])));
    const { parts } = acceptStaged(AutoMovieKinematicsSolveOrder.order({
      staging, active, open: null, rows: active, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    }));
    assert.equal(parts.length, 1);
    return parts[0] ?? { statements: active, unknowns: [], after: new Int32Array() };
  };
  const solve = (
    staging: IAutoMovieResolvedStaging, part: IAutoMovieResolvedPart, near: IAutoMovieResolvedPose, speeds: readonly AutoMovieKinematicsPoseSolve.ISpeed[] = [],
  ): AutoMovieKinematicsPoseSolve.ISolved =>
    acceptStaged(AutoMovieKinematicsPoseSolve.solve({
      staging, part, near, second: 0, side: "right", seconds: new Float64Array(staging.moments.length),
      costs: new Float64Array(part.unknowns.reduce((sum, one) => sum + (one.root ? 6 : 0) + one.coordinates.length, 0)).fill(1),
      guess: null, kept: [], ways: [], bases: null, habits: new Int32Array(), masses: [], reach: null, rates: null, speeds, rounds: 60,
    }));

  test("contacts of unlike bodies are met within the tolerance", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, ids: readonly string[]])[] = [
      [PERSON_LIFTS_STAGING, ["left-stands", "right-stands"]],
      [EXCAVATOR_DIGS_STAGING, ["left-bears", "right-bears"]],
    ];
    for (const [declared, ids] of cases) {
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
      const near = rest(staging);
      const lifted: IAutoMovieResolvedPose = { bodies: near.bodies.map((body) => (body.body === 1
        ? { ...body, root: { ...body.root, position: { ...body.root.position, y: body.root.position.y + 0.03 } } } : body)) };
      const { answers, stopped } = solve(staging, partOf(staging, ids), lifted);
      assert.equal(stopped, "settled");
      assert.ok(answers.length > 0 && answers.every((answer) => answer.outcome.type === "met"));
    }
  });

  test("a pose that already holds is returned as it came", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["left-stands", "right-stands"]);
    const once = solve(staging, part, rest(staging)).pose;
    const near: IAutoMovieResolvedPose = { bodies: rest(staging).bodies.map((body) => once.bodies.find((one) => one.body === body.body) ?? body) };
    const twice = solve(staging, part, near).pose;
    twice.bodies.forEach((body, index) => assert.deepEqual([...body.values], [...(once.bodies[index]?.values ?? [])]));
  });

  test("a coordinate outside the part keeps its value to the last bit", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["holds"]);
    const arm: IAutoMovieResolvedPart = { ...part, unknowns: part.unknowns.map((one) => ({ ...one, root: false, coordinates: one.coordinates.slice(-2) })) };
    const near = rest(staging);
    const { pose } = solve(staging, arm, near);
    for (const body of pose.bodies) {
      const free = new Set(arm.unknowns.find((one) => one.body === body.body)?.coordinates);
      body.values.forEach((value, index) => { if (!free.has(index)) assert.equal(value, near.bodies[body.body]?.values[index]); });
    }
  });

  test("a place beyond the chain is missed by the distance that lacks", (): void => {
    const declared: IAutoMovieStaging = {
      ...EXCAVATOR_DIGS_STAGING,
      statements: [
        ...EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
        {
          type: "goal", id: "far", location: EXCAVATOR_DIGS_STAGING.location, when: { type: "moment", at: { type: "instant", id: "start" } },
          aim: {
            type: "frame", in: { type: "body", body: "excavator", frame: "house" }, frame: { type: "body", body: "excavator", frame: "teeth" },
            hold: { x: { type: "open" }, y: { type: "held", value: 0.8 }, z: { type: "held", value: 0.9 + 5 + 2.6 + 0.8 + 1 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
      ],
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const { answers } = solve(staging, partOf(staging, ["far"]), rest(staging));
    const missed = answers.find((answer) => answer.outcome.type === "impossible" || answer.outcome.type === "nearest");
    assert.ok(missed && "remains" in missed.outcome);
    assert.ok("remains" in missed.outcome && Math.abs(Math.abs(missed.outcome.remains.value) - 1) < 0.02);
  });

  test("a pose that no joint has come to gives no speed, and one after a way gives some", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["holds"]);
    const near = rest(staging);
    const first = solve(staging, part, near).pose;
    const there: IAutoMovieResolvedPose = { bodies: near.bodies.map((body) => first.bodies.find((one) => one.body === body.body) ?? body) };
    const freedoms: number = part.unknowns.reduce((sum, one) => sum + (one.root ? 6 : 0) + one.coordinates.length, 0);
    const ask = (from: IAutoMovieResolvedPose, share: number = Number.NaN): AutoMovieKinematicsPoseSolve.ISpeed => ({
      statement: part.statements[0] ?? -1, direction: { x: 0, y: 1, z: 0 }, wanted: null, tolerance: 0.1, from,
      over: new Float64Array(freedoms).fill(0.5), peaks: new Float64Array(freedoms).fill(0.5), shares: new Float64Array(freedoms).fill(share),
    });
    const away: IAutoMovieResolvedPose = { bodies: there.bodies.map((body) => ({ ...body, values: body.values.map((value) => value - 5) })) };
    const { speeds } = solve(staging, part, there, [ask(there), ask(away), ask(away, 0.9)]);
    assert.ok(Math.abs(speeds[0] ?? 1) < 1e-6 && (speeds[1] ?? 0) > 0.01);
    // A movement that is nearly over is slower than one that may be at its fastest.
    assert.ok((speeds[2] ?? 1) < (speeds[1] ?? 0));
  });

  test("the order of the statements changes nothing", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["left-stands", "right-stands"]);
    const turned: IAutoMovieResolvedPart = { ...part, statements: part.statements.slice().reverse() };
    assert.deepEqual(solve(staging, turned, rest(staging)).pose, solve(staging, part, rest(staging)).pose);
  });
});
