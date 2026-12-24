import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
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
      const values = start?.values ?? Float64Array.from(body.rig.coordinates, (one) => one.rest);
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
  const freedomsOf = (part: IAutoMovieResolvedPart): number => part.unknowns.reduce((sum, one) => sum + (one.root ? 6 : 0) + one.coordinates.length, 0);
  const solve = (
    staging: IAutoMovieResolvedStaging, part: IAutoMovieResolvedPart, near: IAutoMovieResolvedPose, more: Partial<AutoMovieKinematicsPoseSolve.IProps> = {},
  ): AutoMovieKinematicsPoseSolve.ISolved =>
    acceptStaged(AutoMovieKinematicsPoseSolve.solve({
      staging, part, near, second: 0, side: "right", seconds: new Float64Array(staging.moments.length),
      costs: new Float64Array(freedomsOf(part)).fill(1), guess: null, kept: [], ways: [], moved: [], solids: null, bases: null,
      habits: new Int32Array(), masses: [], reach: null, rates: null, rounds: 60, ...more,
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
    const { pose: twice, firm } = solve(staging, part, near);
    // Nothing has to be corrected, so the rows do not bend the cost.
    assert.ok(firm === null || Math.abs(firm - 1) < 1e-6);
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
    // The stick bends by 20 degrees at least, and the bucket lies on the line from the boom's hinge to its own.
    const bend: number = (20 * Math.PI) / 180;
    const longest: number = Math.hypot(5 + 2.6 * Math.cos(bend), 2.6 * Math.sin(bend)) + 0.8;
    const declared: IAutoMovieStaging = {
      ...EXCAVATOR_DIGS_STAGING,
      statements: [
        ...EXCAVATOR_DIGS_STAGING.statements.filter((statement) => statement.type === "instant"),
        {
          type: "goal", id: "far", location: EXCAVATOR_DIGS_STAGING.location, when: { type: "moment", at: { type: "instant", id: "start" } },
          aim: {
            type: "frame", in: { type: "body", body: "excavator", frame: "house" }, frame: { type: "body", body: "excavator", frame: "teeth" },
            hold: { x: { type: "open" }, y: { type: "held", value: 0.8 }, z: { type: "held", value: 0.9 + longest + 1 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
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

  test("a guess is read for freedoms that nobody has stated and for no other", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["left-stands", "right-stands"]);
    const near = rest(staging);
    const guess: IAutoMovieResolvedPose = { bodies: near.bodies.map((body) => ({ ...body, values: body.values.map((value) => value + 3) })) };
    // All values are stated here, so the guess changes nothing.
    assert.deepEqual(solve(staging, part, near, { guess }).pose, solve(staging, part, near).pose);
    const open = Int32Array.from({ length: freedomsOf(part) }, (_, index) => index);
    const { answers } = solve(staging, part, near, { guess, habits: open });
    assert.ok(answers.length > 0 && answers.every((answer) => answer.outcome.type === "met"));
  });

  test("an addition that moves a frame gives way to a contact", (): void => {
    const sway: IAutoMovieStagingAddition = {
      type: "addition", id: "sways", location: PERSON_LIFTS_STAGING.location, ramp: 0, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      on: [{ type: "frame", frame: { type: "body", body: "person" }, in: { type: "world" }, move: { x: 0, y: 1, z: 0 } }],
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, statements: [...PERSON_LIFTS_STAGING.statements, sway] }));
    const near = rest(staging);
    const root = near.bodies[1]?.root;
    assert.ok(root);
    const statement: number = staging.statements.findIndex((one) => one.address.path.at(-1) === "sways");
    // A metre is more than the legs can give, and the soles stay where they are.
    const at = { ...root, position: { ...root.position, y: root.position.y + 1 } };
    const { answers } = solve(staging, partOf(staging, ["left-stands", "right-stands"]), near, { moved: [{ statement, target: 0, at, velocity: null, shift: true, turn: false }] });
    const [added, held] = [answers.filter((one) => one.statement === statement), answers.filter((one) => one.statement !== statement)];
    assert.ok(held.length > 0 && held.every((answer) => answer.outcome.type === "met"));
    assert.ok(added.some((answer) => answer.outcome.type !== "met"));
  });

  test("the order of the statements changes nothing", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const part = partOf(staging, ["left-stands", "right-stands"]);
    const turned: IAutoMovieResolvedPart = { ...part, statements: part.statements.slice().reverse() };
    assert.deepEqual(solve(staging, turned, rest(staging)).pose, solve(staging, part, rest(staging)).pose);
  });
});
