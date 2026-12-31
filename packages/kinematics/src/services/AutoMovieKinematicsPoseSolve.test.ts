import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigBend,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingInterval,
  IAutoMovieStagingRelation,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { LASTING } from "../internal/test/LASTING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { askPose } from "../internal/test/askPose";
import { drawChain } from "../internal/test/drawChain";
import { drawWheel } from "../internal/test/drawWheel";
import { measureApart } from "../internal/test/measureApart";
import { placePart } from "../internal/test/placePart";
import { prepareSolids } from "../internal/test/prepareSolids";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { scanPlaneChain } from "../internal/test/scanPlaneChain";
import { stateBodies } from "../internal/test/stateBodies";
import { wishFrame } from "../internal/test/wishFrame";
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
    const { pose: twice } = solve(staging, part, near);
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
          type: "goal", id: "far", when: { type: "moment", at: { type: "instant", id: "start" } },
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
      type: "addition", id: "sways", ramp: 0, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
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

  const DEGREE: number = 180 / Math.PI;
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const { fromAxisAngleVector } = AutoMovieGeometryQuaternion;
  const { add, distance, dot, normalize, scale, subtract } = AutoMovieGeometryVector3;
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const turned = (axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion => fromAxisAngleVector(scale(axis, degrees / DEGREE));
  const place = (x: number, y: number, z: number, rotation: IAutoMovieQuaternion = still): IAutoMovieRigidTransform => ({ position: { x, y, z }, rotation });
  const frame = (body: string, name?: string): IAutoMovieFrameReference => ({ type: "body", body, ...(name === undefined ? {} : { frame: name }) });
  const from: IAutoMovieStagingInterval = { type: "interval", from: { type: "instant", id: "start" }, to: null };
  const relate = (id: string, a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, more: Partial<IAutoMovieStagingRelation> = {}): IAutoMovieStagingRelation =>
    ({ type: "relation", id, during: from, a, b, meet: "frames", hold: {}, ...more });
  const close = (value: number, wanted: number, error: number, name: string = ""): void => assert.ok(Math.abs(value - wanted) <= error, `${name}: ${value} in place of ${wanted}`);

  type Asked = Partial<AutoMovieKinematicsPoseSolve.IProps>;
  type Solved = AutoMovieKinematicsPoseSolve.ISolved;
  const ask = (stated: stateBodies.IStated, more: Asked = {}): Solved => acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, more)));
  /** Every body after a solve, with those outside the part where they were. */
  const whole = ({ pose }: stateBodies.IStated, solved: Pick<Solved, "pose">): IAutoMovieResolvedPose =>
    ({ bodies: pose.bodies.map((one) => solved.pose.bodies.find(({ body }) => body === one.body) ?? one) });
  const meets = ({ answers }: Solved): boolean => answers.every(({ outcome }) => outcome.type === "met");
  const answersOf = (stated: stateBodies.IStated, { answers }: Solved, id: string): readonly AutoMovieKinematicsPoseSolve.IAnswer[] => answers.filter(({ statement }) => statement === stated.numbers.get(id)!);
  /** Ids of the statements and names of the limits that stand against a wish. */
  const againstOf = (answers: readonly AutoMovieKinematicsPoseSolve.IAnswer[]): readonly string[] => answers.flatMap(({ outcome }) =>
    (outcome.type === "nearest" || outcome.type === "impossible" ? outcome.against.map((one) => (one.type === "limit" ? `${one.part}.${one.field}` : one.statement.path.at(-1)!)) : []));

  const LENGTHS: readonly [number, number, number] = [0.5, 0.4, 0.3];
  const BASE: readonly number[] = [25, 35, 40];
  /** A chain of hinges about one axis whose links stay in the plane of +Y and +Z. */
  const plane = (lengths: readonly number[], freedoms: Readonly<Record<number, Partial<IAutoMovieRigFreedom>>> = {}, more: Partial<IAutoMovieRig> = {}, id: string = "plane"): IAutoMovieRig =>
    drawChain(id, lengths.map((length, index) => ({ length, ...(freedoms[index] === undefined ? {} : { freedom: freedoms[index] }) })), more);
  const joints = (values: readonly number[]): readonly IAutoMovieStagingValue[] => values.map((value, index) => ({ of: `joint-${index + 1}`, value }));
  /** Where a link of the plane chain ends, from its turns alone. */
  const endOf = (values: ArrayLike<number>, lengths: readonly number[] = LENGTHS, links: number = lengths.length): readonly [y: number, z: number] => {
    let [y, z, turn]: [number, number, number] = [0, 0, 0];
    for (let link: number = 0; link < links; ++link) {
      turn += values[link]! / DEGREE;
      [y, z] = [y + lengths[link]! * Math.cos(turn), z + lengths[link]! * Math.sin(turn)];
    }
    return [y, z];
  };
  const apart = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]): number => Math.hypot(a - c, b - d);
  const reachTo = ([y, z]: readonly [number, number], base: readonly number[] = BASE, rig: IAutoMovieRig = plane(LENGTHS)): stateBodies.IStated =>
    stateBodies({ bodies: [{ rig, fixed: true, values: joints(base) }], statements: [wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y, z } })] });
  const DIRECTIONS: readonly (readonly [number, number])[] = Array.from({ length: 12 }, (_, index) => [Math.cos(index * Math.PI / 6), Math.sin(index * Math.PI / 6)]);
  const beside = ([y, z]: readonly [number, number], [a, b]: readonly [number, number], far: number): readonly [number, number] => [y + far * a, z + far * b];
  const valuesOf = ({ pose }: Solved, body: number = 0): Float64Array => pose.bodies.find((one) => one.body === body)!.values;

  test("the departure is the least that a scan of the free turn finds", (): void => {
    for (const costs of [[1, 1, 1], [1, 1, 100]])
      for (const direction of DIRECTIONS)
        for (const far of [0.02, 0.05]) {
          const goal = beside(endOf(BASE), direction, far);
          const found = scanPlaneChain({ lengths: LENGTHS, base: BASE, costs, place: goal });
          const solved = ask(reachTo(goal), { costs: Float64Array.from(costs) });
          assert.ok(meets(solved) && solved.eased);
          assert.ok(apart(endOf(valuesOf(solved)), goal) <= 1e-3);
          // Below a thousandth of its range a step is small and the solve ends.
          found.values.forEach((value, index) => close(valuesOf(solved)[index]!, value, 0.35, `${costs} ${goal} ${index}`));
        }
  });

  test("a turn is divided by the costs of those that share it", (): void => {
    const stated = stateBodies({ bodies: [{ rig: plane(LENGTHS), fixed: true }], statements: [wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { turnX: 60 } })] });
    for (const [costs, wanted] of [[[1, 1, 1], [20, 20, 20]], [[1, 1, 100], [60 / 2.01, 60 / 2.01, 0.6 / 2.01]]] as const) {
      const solved = ask(stated, { costs: Float64Array.from(costs) });
      wanted.forEach((value, index) => close(valuesOf(solved)[index]!, value, 1e-3));
    }
  });

  test("a trunk that is cut into more joints gives equal answers when its costs count as one turn", (): void => {
    // All hinges of the trunk stand at one place, so a cut changes no reach.
    const cut = (shares: readonly number[], stated: boolean): readonly number[] => {
      const lengths: readonly number[] = [...shares.map((_, index) => (index === shares.length - 1 ? 0.5 : 0)), 0.4, 0.3];
      const parts = shares.map((share, index) => ({ coordinate: { of: `joint-${index + 1}` }, share }));
      const rig = plane(lengths, {}, stated ? { shares: [{ id: "trunk", parts }] } : {});
      const costs: readonly number[] = [...shares.map((share) => 1 / (shares.length * share * share)), 1, 1];
      const solved = ask(reachTo([0.45, 0.8], [...shares.map((share) => 25 * share), 35, 40], rig), { costs: Float64Array.from(costs) });
      assert.ok(meets(solved));
      const values = valuesOf(solved);
      const trunk: number = values.subarray(0, shares.length).reduce((sum, value) => sum + value, 0);
      shares.forEach((share, index) => close(values[index]!, share * trunk, 0.05));
      return [trunk, ...values.subarray(shares.length)];
    };
    const one = cut([1], false);
    for (const [shares, stated] of [[Array.from({ length: 4 }, () => 1 / 4), false], [Array.from({ length: 24 }, () => 1 / 24), false], [[0.4, 0.3, 0.2, 0.1], true]] as const)
      cut(shares, stated).forEach((value, index) => close(value, one[index]!, 0.35, `${shares.length} joints, turn ${index}`));
  });

  test("a place beyond all lengths is proven to lack what they lack", (): void => {
    for (const lack of [0.01, 0.1, 1])
      for (const angle of [30, 60, 100]) {
        const goal: readonly [number, number] = [(1.2 + lack) * Math.cos(angle / DEGREE), (1.2 + lack) * Math.sin(angle / DEGREE)];
        const solved = ask(reachTo(goal), { rounds: 200 });
        assert.ok(solved.answers.length > 0);
        for (const { outcome } of solved.answers) {
          assert.ok(outcome.type === "impossible");
          close(outcome.remains.value, lack, 1e-9);
          assert.ok(outcome.against.length > 0 && outcome.against.every(({ type }) => type === "limit"));
        }
        close(apart(endOf(valuesOf(solved)), goal), lack, 2e-3);
      }
  });

  test("a chain of 200 hinges reaches its place, and one beyond its length is told with what lacks", (): void => {
    const lengths: readonly number[] = new Array<number>(200).fill(0.006);
    const base: readonly number[] = new Array<number>(200).fill(0.5);
    const rig: IAutoMovieRig = plane(lengths);
    const goal: readonly [number, number] = beside(endOf(base, lengths), [-0.6, 0.8], 0.05);
    const solved = ask(reachTo(goal, base, rig), { rounds: 200 });
    assert.equal(valuesOf(solved).length, 200);
    assert.ok(meets(solved));
    assert.ok(apart(endOf(valuesOf(solved), lengths), goal) <= 1e-3);
    const lack: number = 0.1;
    const beyond: readonly [number, number] = [(1.2 + lack) * Math.cos(40 / DEGREE), (1.2 + lack) * Math.sin(40 / DEGREE)];
    const missed = ask(reachTo(beyond, base, rig), { rounds: 200 });
    assert.ok(missed.answers.length > 0);
    for (const { outcome } of missed.answers) {
      assert.ok(outcome.type === "impossible");
      close(outcome.remains.value, lack, 1e-9);
    }
    assert.ok(apart(endOf(valuesOf(missed), lengths), beyond) >= lack - 1e-9);
  });

  test("the stronger of two wishes is met, and the weaker one misses only what is left", (): void => {
    // The last link is 0.3 long and the two places lie 0.5 apart.
    const [inner, outer]: readonly (readonly [number, number])[] = [[0.6, 0.5], [0.3, 0.9]];
    for (const strong of ["inner", "outer"]) {
      const rankOf = (id: string): number => (id === strong ? 1000 : 1001);
      const stated = stateBodies({ bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }], statements: [
        wishFrame({ id: "inner", rank: rankOf("inner"), of: frame("plane", "link-3"), hold: { y: inner![0], z: inner![1] } }),
        wishFrame({ id: "outer", rank: rankOf("outer"), of: frame("plane", "tip"), hold: { y: outer![0], z: outer![1] } }),
      ] });
      const solved = ask(stated, { rounds: 200 });
      const [first, second] = [apart(endOf(valuesOf(solved), LENGTHS, 2), inner!), apart(endOf(valuesOf(solved)), outer!)];
      // Each direction is met to a tenth of its tolerance.
      assert.ok((strong === "inner" ? first : second) <= Math.SQRT2 * 1e-4);
      close(strong === "inner" ? second : first, 0.2, 2e-3);
      const missed = answersOf(stated, solved, strong === "inner" ? "outer" : "inner");
      assert.ok(missed.some(({ outcome }) => outcome.type === "nearest"));
      assert.ok(againstOf(missed).includes(strong));
    }
  });

  test("two wishes of one rank share a miss by their weights", (): void => {
    const [y, z] = endOf(BASE);
    const stated = stateBodies({ bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }], statements: [
      wishFrame({ id: "light", rank: 1000, weight: 1, of: frame("plane", "tip"), hold: { y: y - 0.05, z } }), wishFrame({ id: "heavy", rank: 1000, weight: 3, of: frame("plane", "tip"), hold: { y: y + 0.05, z } }),
    ] });
    const solved = ask(stated);
    const [there, across] = endOf(valuesOf(solved));
    close(there, y + 0.025, 1e-3);
    close(across, z, 1e-3);
    assert.deepEqual([againstOf(answersOf(stated, solved, "light")), againstOf(answersOf(stated, solved, "heavy"))], [["heavy"], ["light"]]);
  });

  test("two bodies that hold each other give way alike, whichever stands first", (): void => {
    const build = (order: readonly string[]): stateBodies.IStated => stateBodies({
      bodies: order.map((id) => ({ id, rig: plane(LENGTHS), fixed: true, place: id === "one" ? place(0, 0, 0) : place(0, 0, 1.3, turned(Y, 180)), values: joints([20, 20, 20]) })),
      statements: [relate("held", frame("one", "tip"), frame("other", "tip"), { hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } })],
    });
    const [first, second] = [ask(build(["one", "other"])), ask(build(["other", "one"]))];
    assert.ok(meets(first) && meets(second));
    for (const solved of [first, second]) {
      close(endOf(valuesOf(solved, 0))[1], 0.65, 1e-3);
      valuesOf(solved, 0).forEach((value, index) => close(value, valuesOf(solved, 1)[index]!, 0.35));
    }
    valuesOf(first, 0).forEach((value, index) => close(value, valuesOf(second, 1)[index]!, 0.35));
  });

  test("a target on another body is followed when only that body moves", (): void => {
    const [y, z] = endOf(BASE);
    const at = (more: number): readonly [number, number] => {
      const stated = stateBodies({
        bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }, { rig: GROUND_RIG, id: "mark", fixed: true, place: place(0, y - 0.02 - more, z) }],
        statements: [wishFrame({ id: "asked", around: frame("mark"), of: frame("plane", "tip"), hold: { y: 0, z: 0 } })],
      });
      const solved = ask(stated);
      assert.ok(meets(solved) && solved.pose.bodies.every(({ body }) => body === 0));
      return endOf(valuesOf(solved));
    };
    const [before, after] = [at(0), at(0.03)];
    close(before[0] - after[0], 0.03, 3e-4);
    close(before[1], after[1], 3e-4);
  });

  test("a target that turns is followed with its attitude", (): void => {
    const lengths: readonly number[] = [0.4, 0.35, 0.3, 0.2];
    for (const wanted of [[60, 40, 30, 20], [-20, 70, 60, 10], [40, -30, 80, 50]]) {
      const [y, z] = endOf(wanted, lengths);
      const turn: number = wanted.reduce((sum, value) => sum + value, 0);
      const stated = stateBodies({
        bodies: [{ rig: plane(lengths), fixed: true, values: joints([10, 10, 10, 10]) }, { rig: GROUND_RIG, id: "mark", fixed: true, place: place(0, y, z, turned(X, turn)) }],
        statements: [wishFrame({ id: "asked", around: frame("mark"), of: frame("plane", "tip"), hold: { y: 0, z: 0, turnX: 0 } })],
      });
      const solved = ask(stated, { rounds: 200 });
      assert.ok(meets(solved), `${wanted}`);
      assert.ok(apart(endOf(valuesOf(solved), lengths), [y, z]) <= 1.5e-3);
      close(valuesOf(solved).reduce((sum, value) => sum + value, 0), turn, 0.1);
    }
  });

  test("a stated pose is kept near while its target moves, and no joint jumps from a firm pose", (): void => {
    const start = endOf(BASE);
    for (const direction of DIRECTIONS) {
      let before: Solved = ask(reachTo(start));
      for (let step: number = 1; step <= 30; ++step) {
        const now = ask(reachTo(beside(start, direction, step / 100)), { rounds: 200 });
        if (!meets(now)) break;
        const jump: number = valuesOf(now).reduce((most, value, index) => Math.max(most, Math.abs(value - valuesOf(before)[index]!)), 0);
        if (jump > 10) {
          const { firm } = scanPlaneChain({ lengths: LENGTHS, base: BASE, costs: [1, 1, 1], place: beside(start, direction, (step - 1) / 100) });
          assert.ok(firm < 0.5, `${direction}, ${step} cm: ${jump} degrees after ${firm}`);
        }
        if (step <= 10) valuesOf(now).forEach((value, index) => close(value, BASE[index]!, 10 * step, `${direction}, ${step} cm`));
        before = now;
      }
    }
  });

  test("a stated pose begins at its base, whatever another valley is guessed", (): void => {
    const stated = reachTo([0.45, 0.8]);
    const guess: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({ ...one, values: Float64Array.of(100, -35, -40) })) };
    assert.deepEqual(ask(stated, { guess }).pose, ask(stated).pose);
  });

  test("comfort moves what nobody has stated and nothing else", (): void => {
    const comfort = { type: "square", below: 1, above: 1 } as const;
    const stated = stateBodies({ bodies: [{ rig: plane(LENGTHS, { 0: { comfort }, 1: { comfort }, 2: { comfort } }), fixed: true, values: joints(BASE) }], statements: [] });
    // Departure and comfort cost the same, so each of them gets half.
    const cases: readonly (readonly [habits: readonly number[], wanted: readonly number[]])[] = [[[2], [25, 35, 20]], [[0, 1], [12.5, 17.5, 40]], [[], BASE]];
    const guess: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({ ...one, values: Float64Array.of(-60, 90, -30) })) };
    for (const [habits, wanted] of cases)
      for (const solved of [ask(stated, { habits: Int32Array.from(habits) }), ask(stated, { habits: Int32Array.from(habits), guess })])
        wanted.forEach((value, index) => close(valuesOf(solved)[index]!, value, habits.includes(index) ? 1e-3 : 0));
  });

  /**
   * A shoulder of three hinges at one place, an upper link, an elbow and a lower link. The way
   * to the wanted side turns the upper link by up to 174 degrees, so its hinge admits more.
   */
  const limb = (bend?: IAutoMovieRigBend): IAutoMovieRig => drawChain("limb", [{ length: 0 }, { length: 0, direction: Z }, { length: 0.3, direction: Y, freedom: { range: { least: -270, most: 270 } } }, { length: 0.3 }], {
    ends: [{ id: "chain", from: "base", site: "tip", rest: place(0, 0.6, 0), ...(bend === undefined ? {} : { bend }) }],
  });

  test("the free turn of a chain follows the rule of its rig where nobody has stated it", (): void => {
    const side: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
    const walking: IAutoMovieVector3 = { x: 0, y: 0, z: 1.2 };
    const cases: readonly (readonly [bend: IAutoMovieRigBend, speed: IAutoMovieVector3 | null, wanted: IAutoMovieVector3])[] = [
      [{ type: "toward", joint: "joint-4", direction: side }, null, side], [{ type: "travel", joint: "joint-4", direction: side }, null, side],
      [{ type: "travel", joint: "joint-4", direction: side }, walking, Z], [{ type: "table", joint: "joint-4", rows: [{ place: { x: 0.2, y: 0.3, z: 0.2 }, direction: side }] }, null, side],
    ];
    const build = (rig: IAutoMovieRig): stateBodies.IStated => stateBodies({
      bodies: [{ rig, fixed: true, values: joints([30, 10, 0, 60]) }], statements: [wishFrame({ id: "asked", of: frame("limb", "tip"), hold: { x: 0.2, y: 0.35, z: 0.25 } })],
    });
    for (const [bend, linear, wanted] of cases) {
      const stated = build(limb(bend));
      const near: IAutoMovieResolvedPose = linear === null ? stated.pose : { bodies: stated.pose.bodies.map((one) => ({ ...one, velocity: { linear, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length) })) };
      const solved = ask(stated, { near, habits: Int32Array.of(0, 1, 2, 3), rounds: 200 });
      assert.ok(meets(solved));
      const line: IAutoMovieVector3 = normalize(placePart(stated.staging, solved.pose, "limb", "tip").position);
      const square = (vector: IAutoMovieVector3): IAutoMovieVector3 => normalize(subtract(vector, scale(line, dot(vector, line))));
      const cosine: number = dot(square(placePart(stated.staging, solved.pose, "limb", "link-4").position), square(wanted));
      assert.ok(Math.acos(Math.min(1, cosine)) * DEGREE < 0.5, `${bend.type}: ${cosine}`);
      // One stated joint of the shoulder says already where the elbow stands.
      assert.deepEqual(ask(stated, { habits: Int32Array.of(1, 2, 3) }).pose, ask(build(limb()), { habits: Int32Array.of(1, 2, 3) }).pose);
    }
  });

  test("the rates carry the pose along with a target that moves", (): void => {
    const start = beside(endOf(BASE), [-0.6, 0.8], 0.04);
    for (const [vy, vz] of [[0.5, 0], [-0.2, 0.3], [0, -0.6]] as const) {
      const stated = stateBodies({
        bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }, { rig: GROUND_RIG, id: "mark", fixed: true, place: place(0, ...start) }],
        statements: [wishFrame({ id: "asked", around: frame("mark"), of: frame("plane", "tip"), hold: { y: 0, z: 0 }, when: LASTING })],
      });
      const near: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({
        ...one, velocity: { linear: one.body === 1 ? { x: 0, y: vy, z: vz } : { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length),
      })) };
      const solved = ask(stated, { near });
      const { rates } = solved.pose.bodies[0]!;
      assert.ok(rates !== null);
      const step: number = 1e-3;
      // The base stands still, so the least rates have no part along the turns that leave the tip where it is.
      const values = valuesOf(solved);
      const [tip, hinges] = [endOf(values), LENGTHS.map((_, link) => endOf(values, LENGTHS, link))];
      const [up, along] = [hinges.map(([, z]) => z - tip[1]), hinges.map(([y]) => tip[0] - y)];
      const free: readonly number[] = [0, 1, 2].map((index) => up[(index + 1) % 3]! * along[(index + 2) % 3]! - up[(index + 2) % 3]! * along[(index + 1) % 3]!);
      const part: number = free.reduce((sum, one, index) => sum + one * rates[index]!, 0);
      close(part / (Math.hypot(...free) * Math.hypot(...rates)), 0, 1e-6, `${vy} ${vz}`);
      const [then, later] = [-step, step].map((seconds) => endOf(valuesOf(solved).map((value, index) => value + seconds * rates[index]!)));
      close((later![0] - then![0]) / (2 * step), vy, 1e-4);
      close((later![1] - then![1]) / (2 * step), vz, 1e-4);
    }
  });

  test("a coordinate that touches the end of its range rests there while its body passes with one rate", (): void => {
    let inward: number = 0;
    for (const [joint, field, sign] of [[0, "most", 1], [2, "least", -1]] as const)
      for (const [vy, vz] of [[0.3, 0.2], [-0.3, -0.2], [0.1, -0.4], [-0.1, 0.4]] as const) {
        const rig: IAutoMovieRig = plane(LENGTHS, { [joint]: { range: { least: -170, most: 170, [field]: BASE[joint]! }, rest: BASE[joint]! } });
        const stated = stateBodies({
          bodies: [{ rig, fixed: true, values: joints(BASE) }, { rig: GROUND_RIG, id: "mark", fixed: true, place: place(0, ...endOf(BASE)) }],
          statements: [wishFrame({ id: "asked", around: frame("mark"), of: frame("plane", "tip"), hold: { y: 0, z: 0 }, when: LASTING })],
        });
        const near: IAutoMovieResolvedPose = { bodies: stated.pose.bodies.map((one) => ({
          ...one, velocity: { linear: one.body === 1 ? { x: 0, y: vy, z: vz } : { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length),
        })) };
        const [ends, passes] = [ask(stated, { near }), ask(stated, { near, passing: Int32Array.of(0) })].map((solved) => {
          const rates: Float64Array | null = solved.pose.bodies[0]!.rates;
          assert.ok(rates !== null);
          const [then, later] = [-1e-4, 1e-4].map((seconds) => endOf(valuesOf(solved).map((value, index) => value + seconds * rates[index]!)));
          close((later![0] - then![0]) / 2e-4, vy, 1e-4);
          close((later![1] - then![1]) / 2e-4, vz, 1e-4);
          return rates[joint]! * sign;
        });
        // One that begins or ends here may leave the end inward, and one that passes may not.
        assert.ok(ends! <= 1e-9);
        if (ends! < -1) ++inward;
        close(passes!, 0, 1e-9, `joint ${joint}, ${vy} ${vz}`);
      }
    assert.ok(inward >= 2, "no rate that leads inward was tried");
  });

  test("a speed that a stretched chain cannot give is told and moves no pose", (): void => {
    const build = (speed: IAutoMovieVector3 | null): stateBodies.IStated => stateBodies({
      bodies: [{ rig: plane(LENGTHS), fixed: true }],
      statements: [wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y: 1.2, z: 0 }, ...(speed === null ? {} : { speed: { velocity: { linear: speed }, speedTolerance: 0.01 } }) })],
    });
    const read = (speed: IAutoMovieVector3 | null): Solved => {
      const stated = build(speed);
      return ask(stated, { near: { bodies: stated.pose.bodies.map((one) => ({ ...one, velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }, rates: new Float64Array(one.values.length) })) } });
    };
    const [plain, along, across] = [read(null), read({ x: 0, y: 0.5, z: 0 }), read({ x: 0, y: 0, z: 0.5 })];
    for (const solved of [along, across]) assert.deepEqual(valuesOf(solved), valuesOf(plain));
    const wishOf = ({ answers }: Solved) => answers.find(({ part }) => part === "velocity.linear")!.outcome;
    const [missed, given] = [wishOf(along), wishOf(across)];
    assert.ok(missed.type === "nearest" && missed.remains.unit === "m/s");
    close(missed.remains.value, 0.5, 1e-6);
    assert.equal(given.type, "met");
    const { rates } = across.pose.bodies[0]!;
    // Straight up, a link moves the tip sideways by the way from its hinge.
    close(rates!.reduce((sum, rate, index) => sum + (rate / DEGREE) * LENGTHS.slice(index).reduce((far, length) => far + length, 0), 0), 0.5, 1e-6);
  });

  const sway = (body: string): IAutoMovieStagingAddition => ({
    type: "addition", id: "sways", ramp: 0, during: from, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
    on: [{ type: "frame", frame: frame(body, "tip"), in: { type: "world" }, move: { x: 0, y: 0.02, z: 0 } }],
  });
  const lifted = (stated: stateBodies.IStated, pose: IAutoMovieResolvedPose, body: string, height: number): AutoMovieKinematicsPoseSolve.IProps["moved"] => {
    const { position, rotation } = placePart(stated.staging, pose, body, "tip");
    return [{ statement: stated.numbers.get("sways")!, target: 0, at: { position: add(position, { x: 0, y: height, z: 0 }), rotation }, velocity: null, shift: true, turn: false }];
  };

  test("a frame that an addition moves takes along what holds it and gives way to what is held", (): void => {
    const [y, z] = endOf([20, 20, 20]);
    const open = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
    const pair = stateBodies({
      bodies: ["one", "other"].map((id) => ({ id, rig: plane(LENGTHS), fixed: true, place: id === "one" ? place(0, 0, 0) : place(0, 0, 2 * z, turned(Y, 180)), values: joints([20, 20, 20]) })),
      statements: [relate("held", frame("one", "tip"), frame("other", "tip"), { hold: open }), sway("one")],
    });
    const both = ask(pair, { moved: lifted(pair, pair.pose, "one", 0.02) });
    assert.ok(meets(both));
    const [one, other] = ["one", "other"].map((id) => placePart(pair.staging, whole(pair, both), id, "tip").position);
    assert.ok(distance(one!, other!) <= 5e-4);
    close(one!.y, y + 0.02, 5e-4);

    const table = stateBodies({
      bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints([20, 20, 20]) }, { rig: GROUND_RIG, fixed: true, place: place(0, y, z) }],
      statements: [relate("lies", frame("ground", "top"), frame("plane", "tip"), { hold: open }), sway("plane")],
    });
    const held = ask(table, { moved: lifted(table, table.pose, "plane", 0.02) });
    assert.ok(apart(endOf(valuesOf(held)), [y, z]) <= 1e-4);
    assert.ok(answersOf(table, held, "lies").every(({ outcome }) => outcome.type === "met"));
    const taken = answersOf(table, held, "sways").find(({ part }) => part === "y")!.outcome;
    assert.ok(taken.type === "nearest");
    close(taken.remains.value, 0.02, 1e-4);
    assert.ok(againstOf(answersOf(table, held, "sways")).includes("lies"));
  });

  test("an addition of 0 beside a large correction changes no bit", (): void => {
    const [y, z] = beside(endOf(BASE), [-0.8, 0.6], 0.2);
    const stated = stateBodies({ bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }], statements: [wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y, z } }), sway("plane")] });
    const first = ask(stated, { rounds: 200 });
    assert.ok(meets(first));
    const second = ask(stated, { near: first.pose, moved: lifted(stated, first.pose, "plane", 0) });
    assert.ok(meets(second));
    assert.deepEqual(valuesOf(second), valuesOf(first));
  });

  /** The plane chain as round bars of 3 cm. */
  const RADIUS: number = 0.03;
  const bars = (lengths: readonly number[]): IAutoMovieRig => drawChain("plane", lengths.map((length, index) => ({
    length, solids: [{ kind: "capsule", id: `bar-${index + 1}`, material: "steel", radius: RADIUS, halfLength: length / 2 - RADIUS, transform: place(0, length / 2, 0) }],
  })));
  /** A wall that reaches lower than the chain, so there is a way over it and none below. */
  const wall = (front: number, back: number, top: number, low: number = -2): stateBodies.IBody => ({
    fixed: true, place: place(0, (top + low) / 2, (front + back) / 2),
    rig: {
      type: "rig", id: "wall", materials: [{ id: "steel", friction: 0.4 }],
      links: [{ id: "wall", mass: null, solids: [{ kind: "box", id: "stone", material: "steel", halfExtents: { x: 1, y: (top - low) / 2, z: (back - front) / 2 }, transform: place(0, 0, 0) }] }],
    },
  });
  const guarded = (base: readonly number[], goal: readonly [number, number], barrier: stateBodies.IBody): stateBodies.IStated => stateBodies({
    bodies: [{ rig: bars(LENGTHS), fixed: true, values: joints(base) }, barrier],
    statements: [
      wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y: goal[0], z: goal[1] } }),
      { type: "meeting", id: "keeps", during: from, a: { bodies: ["plane"] }, b: { bodies: ["wall"] }, law: { type: "clear" } },
    ],
  });
  const pairs = (stated: stateBodies.IStated, gap: number, slack: number): NonNullable<AutoMovieKinematicsPoseSolve.IProps["solids"]> =>
    prepareSolids(stated.staging, LENGTHS.map((_, index) => ({ a: ["plane", `link-${index + 1}`], b: ["wall", "wall"], gap, statement: stated.numbers.get("keeps")!, rank: 200 })), slack);
  /** Least distance between the bars and the wall, from many points of each bar. */
  const gapOf = (values: Float64Array, front: number, back: number, top: number): number => {
    let least: number = Infinity;
    let turn: number = 0;
    LENGTHS.forEach((length, link) => {
      const [y, z] = endOf(values, LENGTHS, link);
      turn += values[link]! / DEGREE;
      for (let share: number = 0; share <= 400; ++share) {
        const along: number = RADIUS + (length - 2 * RADIUS) * (share / 400);
        const [here, there] = [y + along * Math.cos(turn), z + along * Math.sin(turn)];
        least = Math.min(least, Math.hypot(Math.max(here - top, 0), Math.max(front - there, there - back, 0)) - RADIUS);
      }
    });
    return least;
  };

  test("a solid stops at its gap and the slack in front of another one", (): void => {
    for (const gap of [0, 0.01]) {
      const stated = guarded([10, 10, 10], [0.7, 0.8], wall(0.6, 0.65, 3));
      const solved = ask(stated, { solids: pairs(stated, gap, 0.002), rounds: 200 });
      close(gapOf(valuesOf(solved), 0.6, 0.65, 3), gap + 0.002, 1e-4, `gap ${gap}`);
      assert.ok(answersOf(stated, solved, "keeps").every(({ outcome, pair }) => outcome.type === "met" && pair >= 0));
      const missed = answersOf(stated, solved, "asked");
      assert.ok(missed.some(({ outcome }) => outcome.type === "nearest"));
      assert.ok(againstOf(missed).includes("keeps"), `${JSON.stringify(missed)} at ${valuesOf(solved)}`);
    }
  });

  test("four legs that lie in one another at rest open no farther than their gap asks", (): void => {
    const comfort = { type: "square", below: 1, above: 1 } as const;
    const [gap, side]: readonly [number, number] = [0.005, 0.078];
    const rig: IAutoMovieRig = {
      ...FOUR_LEGGED_RIG,
      joints: FOUR_LEGGED_RIG.joints!.map((joint) => ({
        ...joint,
        ...(joint.id.endsWith("-upper") ? { frame: { ...joint.frame, position: { ...joint.frame!.position, x: Math.sign(joint.frame!.position.x) * side } } } : {}),
        ...(joint.motion.type === "axes" ? { motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort })) } } : {}),
      })),
    };
    const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
    const solids = prepareSolids(stated.staging, ["fore", "hind"].map((pair) => ({ a: ["four-legged", `${pair}-left-upper`], b: ["four-legged", `${pair}-right-upper`], gap })));
    const { pose } = ask(stated, { solids, habits: Int32Array.from(stated.staging.bodies[0]!.rig.coordinates.keys()), rounds: 200 });
    // The upper legs have a radius of 0.08 metres and are nearest where their upper caps have their middle, 0.08 below the hip.
    const sine: number = (0.08 + gap / 2 - side) / 0.08;
    for (const [name, sign, z] of [["fore-left", 1, 1.3], ["fore-right", -1, 1.3], ["hind-left", 1, -0.3], ["hind-right", -1, -0.3]] as const) {
      const { position } = placePart(stated.staging, pose, "four-legged", `${name}-hoof`);
      close(position.x, sign * (side + 1.1 * sine), 0.01, `${name} opens`);
      close(position.z, z, 0.01, `${name} hangs down`);
    }
  });

  test("a target behind a wall is reached over it and never through it", (): void => {
    const low = guarded([10, 10, 10], [0.35, 0.7], wall(0.55, 0.6, 0.4));
    const over = ask(low, { solids: pairs(low, 0.01, 0.002), rounds: 300 });
    assert.ok(meets(over));
    assert.ok(gapOf(valuesOf(over), 0.55, 0.6, 0.4) >= 0.01 - 1e-3);
    assert.ok(apart(endOf(valuesOf(over)), [0.35, 0.7]) <= 1e-3);

    const high = guarded([10, 10, 10], [0.35, 0.7], wall(0.55, 0.6, 3));
    const before = ask(high, { solids: pairs(high, 0.01, 0.002), rounds: 300 });
    assert.ok(gapOf(valuesOf(before), 0.55, 0.6, 3) >= 0.01 - 1e-3);
    // Behind the front face the bars could keep the gap as well, but they never got there.
    assert.ok([1, 2, 3].every((links) => endOf(valuesOf(before), LENGTHS, links)[1] < 0.55));
    const missed = answersOf(high, before, "asked");
    assert.ok(missed.some(({ outcome }) => outcome.type === "nearest"));
    assert.ok(againstOf(missed).includes("keeps"));
  });

  test("a range that holds a pose back is named, and only then", (): void => {
    const narrow = (): IAutoMovieRig => plane(LENGTHS, { 2: { range: { least: -170, most: 42 } } });
    const goal = endOf([25, 35, 70]);
    const cheap: Float64Array = Float64Array.of(100, 100, 1);
    const pressed = ask(reachTo(goal, BASE, narrow()), { costs: cheap, rounds: 200 });
    assert.ok(meets(pressed));
    close(valuesOf(pressed)[2]!, 42, 1e-9);
    assert.deepEqual(pressed.limits, [{ type: "limit", body: "plane", part: "joint-3", field: "range", limit: { value: 42, unit: "deg" } }]);
    assert.deepEqual(ask(reachTo(endOf([25, 35, 35]), BASE, narrow()), { costs: cheap }).limits, []);

    // With the attitude asked too, both sides of the elbow need more than the last joint has.
    const stated = stateBodies({ bodies: [{ rig: narrow(), fixed: true, values: joints(BASE) }], statements: [
      wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y: endOf([20, 30, 60])[0], z: endOf([20, 30, 60])[1], turnX: 110 } }),
    ] });
    const missed = ask(stated, { rounds: 200 });
    assert.ok(answersOf(stated, missed, "asked").some(({ outcome }) => outcome.type === "nearest"));
    assert.ok(againstOf(answersOf(stated, missed, "asked")).includes("joint-3.range"));
    assert.ok(missed.limits.some(({ part, field }) => part === "joint-3" && field === "range"));
  });

  test("a coordinate goes no farther than its speed allows from a pose that is solved", (): void => {
    const stated = reachTo(endOf([60, 50, 40]), BASE, plane(LENGTHS, { 0: { speed: 100 }, 1: { speed: 100 }, 2: { speed: 100 } }));
    const solved = ask(stated, { reach: { from: stated.pose, over: 0.1 }, rounds: 200 });
    valuesOf(solved).forEach((value, index) => assert.ok(Math.abs(value - BASE[index]!) <= 10 + 1e-6));
    assert.ok(solved.answers.some(({ outcome }) => outcome.type === "nearest"));
    assert.ok(solved.limits.some(({ field }) => field === "speed"));
    assert.ok(meets(ask(stated, { reach: { from: stated.pose, over: 1 }, rounds: 200 })));
  });

  test("what a rig couples holds in every answer", (): void => {
    const geared = ask(reachTo(endOf([30, 15, 50]), [20, 10, 30], plane(LENGTHS, {}, {
      couplings: [{ type: "table", id: "geared", leader: { of: "joint-1" }, follower: { of: "joint-2" }, rows: [{ leader: -170, follower: -170 }, { leader: 0, follower: 0 }, { leader: 170, follower: 85 }] }],
    })), { rounds: 200 });
    assert.ok(meets(geared));
    close(valuesOf(geared)[1]!, valuesOf(geared)[0]! * (valuesOf(geared)[0]! > 0 ? 0.5 : 1), 0.01);

    // Free, both joints together bend by more than the sum that they share.
    const goal = endOf([10, 50, 50]);
    const free = ask(reachTo(goal, [20, 30, 28]), { rounds: 200 });
    assert.ok(meets(free) && valuesOf(free)[1]! + valuesOf(free)[2]! > 60);
    const shared = ask(reachTo(goal, [20, 30, 28], plane(LENGTHS, {}, {
      couplings: [{ type: "sum", id: "shared", terms: [{ coordinate: { of: "joint-2" }, factor: 1 }, { coordinate: { of: "joint-3" }, factor: 1 }], range: { least: -300, most: 60 } }],
    })), { rounds: 200 });
    assert.ok(valuesOf(shared)[1]! + valuesOf(shared)[2]! <= 60.01);
    assert.ok(shared.limits.some(({ part }) => part === "shared"));

    const latched = (first: number): Solved => ask(reachTo(endOf([first, 45, 40]), [first - 5, 40, 40], plane(LENGTHS, {}, {
      couplings: [{ type: "latch", id: "bolt", locked: { of: "joint-3" }, by: { of: "joint-1" }, free: { least: 40, most: 170 } }],
    })), { rounds: 200 });
    assert.ok(meets(latched(25)) && meets(latched(60)));
    assert.equal(valuesOf(latched(25))[2], 40);
    assert.notEqual(valuesOf(latched(60))[2], 40);

    // The tip is pinned to the base, so one turn is left and gives the other two.
    const looped = stateBodies({
      bodies: [{ fixed: true, values: joints([40, 60, 60]), rig: plane(LENGTHS, {}, {
        sites: [{ id: "pin", surface: { type: "point" }, on: { type: "link", id: "base", frame: place(0, 0, 0.7) } }],
        couplings: [{ type: "loop", id: "closed", a: "tip", b: "pin", hold: { x: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } } }],
      }) }],
      statements: [wishFrame({ id: "asked", of: frame("plane", "link-1"), hold: { turnX: 60 } })],
    });
    const closed = ask(looped, { rounds: 200 });
    assert.ok(meets(closed));
    close(valuesOf(closed)[0]!, 60, 0.1);
    assert.ok(apart(endOf(valuesOf(closed)), [0, 0.7]) <= 1.5e-4);
  });

  test("a range that depends on another coordinate is widened by it", (): void => {
    const rig = plane(LENGTHS, { 2: { range: { least: -170, most: 110 }, rangeBy: { coordinate: { of: "joint-1" }, rows: [{ at: 0, least: -170, most: 20 }, { at: 90, least: -170, most: 110 }] } } });
    const stated = stateBodies({ bodies: [{ rig, fixed: true, values: joints([20, 30, 30]) }], statements: [wishFrame({ id: "asked", around: frame("plane", "link-2"), of: frame("plane", "link-3"), hold: { turnX: 60 } })] });
    const solved = ask(stated, { rounds: 200 });
    assert.ok(meets(solved));
    // At 40 degrees of the first joint the last one may bend by 60.
    [40, 30, 60].forEach((value, index) => close(valuesOf(solved)[index]!, value, 0.35));
    assert.ok(valuesOf(solved)[2]! <= 20 + valuesOf(solved)[0]! + 1e-9);

    const free = { range: { least: -80, most: 80 }, rest: 0 } as const;
    const twisted = drawChain("knob", [{ length: 0.3, motion: {
      type: "ball", axis: Y, side: X, x: free, y: free, twist: { range: { least: -60, most: 60 }, rest: 0 },
      twistBySwing: [{ x: 0, y: 0, range: { least: -10, most: 10 } }, { x: 60, y: 0, range: { least: -60, most: 60 } }, { x: 0, y: 60, range: { least: -10, most: 10 } }],
    } }]);
    const knob = stateBodies({ bodies: [{ rig: twisted, fixed: true, values: [{ of: "joint-1", axis: "x", value: 15 }] }], statements: [{
      type: "goal", id: "asked", when: { type: "moment", at: { type: "instant", id: "start" } },
      aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "knob", of: "joint-1", axis: "twist" } }, within: { least: 35, most: 35 } },
    }] });
    const swung = ask(knob, { rounds: 200 });
    assert.ok(meets(swung));
    // At this swing 35 degrees lie halfway between the two measured ranges.
    close(valuesOf(swung)[2]!, 35, 0.1);
    close(valuesOf(swung)[0]!, 30, 1);
  });

  test("a goal on a root leaves the correction to the limb, wherever the root begins", (): void => {
    const MIXED: IAutoMovieRig = drawChain("mixed", [{ length: 0.5 }, { length: 0 }, { length: 0, direction: Z }, { length: 0.35, direction: Y }, { length: 0.3 }]);
    const stands: IAutoMovieRigidTransform = place(0.2, 0.1, -0.3, turned(Y, 20));
    const values: readonly number[] = [15, 40, -20, 10, 50];
    const build = (root: IAutoMovieRigidTransform, goal: IAutoMovieVector3): stateBodies.IStated => stateBodies({
      bodies: [{ rig: MIXED, place: root, values: joints(values) }],
      statements: [
        wishFrame({ id: "touches", rank: 1000, of: frame("mixed", "tip"), hold: { ...goal } }),
        wishFrame({ id: "stands", rank: 1001, of: frame("mixed"), hold: { ...stands.position, turnX: 0, turnY: 20, turnZ: 0 } }),
      ],
    });
    const { staging, pose } = build(stands, { x: 0, y: 0, z: 0 });
    const start: IAutoMovieVector3 = placePart(staging, pose, "mixed", "tip").position;
    for (let index: number = 0; index < 60; ++index) {
      // Directions that cover a sphere evenly, each with one of five distances.
      const height: number = 1 - (2 * index + 1) / 60;
      const around: number = index * Math.PI * (3 - Math.sqrt(5));
      const wide: number = Math.sqrt(1 - height * height);
      const far: number = 0.02 * (1 + (index % 5));
      const goal: IAutoMovieVector3 = add(start, scale({ x: wide * Math.cos(around), y: height, z: wide * Math.sin(around) }, far));
      for (const [name, root] of [["at its goal", stands], ["at rest", place(0, 0, 0)]] as const) {
        const stated = build(root, goal);
        const solved = ask(stated, { rounds: 200 });
        assert.ok(meets(solved), `target ${index}, root ${name}`);
        assert.ok(distance(placePart(stated.staging, solved.pose, "mixed", "tip").position, goal) <= 2e-3);
        assert.ok(distance(solved.pose.bodies[0]!.root.position, stands.position) <= 2e-3);
        valuesOf(solved).forEach((value, joint) => close(value, values[joint]!, 10 * 100 * far, `target ${index}, root ${name}, joint ${joint}`));
      }
    }
  });

  test("ids say nothing, and a body of another size takes the same turns", (): void => {
    const read = (id: string, size: number): Float64Array => {
      const [y, z] = beside(endOf(BASE), [-0.6, 0.8], 0.1);
      const solved = ask(stateBodies({
        bodies: [{ rig: plane(LENGTHS.map((length) => length * size), {}, {}, id), fixed: true, values: joints(BASE) }], tolerance: { distance: 0.001 * size },
        statements: [wishFrame({ id: "asked", of: frame(id, "tip"), hold: { y: y * size, z: z * size } })],
      }));
      assert.ok(meets(solved));
      return valuesOf(solved);
    };
    assert.deepEqual(read("another", 1), read("plane", 1));
    for (const size of [0.01, 100]) read("plane", size).forEach((value, index) => close(value, read("plane", 1)[index]!, 1e-6));
  });

  test("moments of one movement that are each solved from rest do not jump", (): void => {
    const range = { least: -90, most: 90 } as const;
    const rig: IAutoMovieRig = drawChain("moved", [X, X, Z, Y, X].map((direction, index) => ({ length: [0.5, 0, 0, 0.35, 0.3][index]!, direction, freedom: { range } })));
    for (let movement: number = 0; movement < 8; ++movement) {
      // Up to half of each range, by numbers that repeat for no joint and no movement.
      const reach: readonly number[] = Array.from({ length: 5 }, (_, index) => 45 * (2 * (((5 * movement + index + 1) * 0.6180339887498949) % 1) - 1));
      let before: Float64Array | null = null;
      for (let moment: number = 0; moment <= 40; ++moment) {
        const posed = stateBodies({ bodies: [{ rig, fixed: true, values: joints(reach.map((value) => (value * moment) / 40)) }], statements: [] });
        const at: IAutoMovieRigidTransform = placePart(posed.staging, posed.pose, "moved", "tip");
        const stated = stateBodies({ bodies: [{ rig, fixed: true }, { rig: GROUND_RIG, id: "mark", fixed: true, place: at }], statements: [relate("held", frame("mark"), frame("moved", "tip"))] });
        const solved = ask(stated, { rounds: 200 });
        assert.ok(meets(solved), `movement ${movement}, moment ${moment}`);
        const now: Float64Array = valuesOf(solved);
        if (before !== null) for (const [index, value] of now.entries()) close(value, before[index]!, 10, `movement ${movement}, moment ${moment}, joint ${index}`);
        before = now;
      }
    }
  });

  test("a common mass is brought to its place and kept inside its edges", (): void => {
    const plain: IAutoMovieRig = plane(LENGTHS);
    // Each link weighs the same around its middle, and the base weighs nothing.
    const rig: IAutoMovieRig = { ...plain, links: plain.links.map((link, index) => {
      const moment: number = index === 0 ? 0 : 0.01;
      return { ...link, mass: { mass: index === 0 ? 0 : 2, centre: { x: 0, y: index === 0 ? 0 : LENGTHS[index - 1]! / 2, z: 0 }, moments: { x: moment, y: moment, z: moment }, products: { x: 0, y: 0, z: 0 } } };
    }) };
    const centreOf = (values: Float64Array): readonly [number, number] => {
      const centres = LENGTHS.map((_, link) => {
        const [one, other] = [endOf(values, LENGTHS, link), endOf(values, LENGTHS, link + 1)];
        return [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2] as const;
      });
      return [centres.reduce((sum, [y]) => sum + y / 3, 0), centres.reduce((sum, [, z]) => sum + z / 3, 0)];
    };
    const stated = stateBodies({ bodies: [{ rig, fixed: true, values: joints(BASE) }], statements: [wishFrame({ id: "asked", rank: 1000, of: frame("plane", "tip"), hold: { z: 1 } })] });
    const placed = ask(stated, { rounds: 200, masses: [{ bodies: Int32Array.of(0), centre: [null, null, 0.3], velocity: null, edges: [], rank: 300 }] });
    close(centreOf(valuesOf(placed))[1], 0.3, 1e-4);
    const edged = ask(stated, { rounds: 200, masses: [{ bodies: Int32Array.of(0), centre: [null, null, 0.1], velocity: null, edges: [{ normal: Z, most: 0.35 }], rank: 300 }] });
    assert.ok(centreOf(valuesOf(edged))[1] <= 0.35 + 1e-3);
    // The goal comes before the way of the mass inside its edges, so it uses all of them.
    assert.ok(endOf(valuesOf(edged))[1] >= endOf(valuesOf(placed))[1]);
  });

  test("a machine draws its teeth along a line and moves nothing else", (): void => {
    const stated = (forward: number): stateBodies.IStated => stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: EXCAVATOR_RIG, values: [{ of: "boom", value: -20 }, { of: "stick", value: 70 }, { of: "bucket", value: 30 }] }],
      statements: [
        ...["left", "right"].map((side) => relate(side, frame("ground", "top"), frame("excavator", `track-${side}`), { meet: "surfaces" })),
        wishFrame({ id: "draws", rank: 1000, of: frame("excavator", "teeth"), hold: { x: start.x + 0.6 * forward, y: start.y, z: start.z - 0.8 * forward } }),
      ],
    });
    let start: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const { staging, pose } = stated(0);
    start = placePart(staging, pose, "excavator", "teeth").position;
    let near: IAutoMovieResolvedPose = pose;
    for (let step: number = 1; step <= 20; ++step) {
      const now = stated(step / 20);
      // The tracks have stood there since the first second.
      const solved = ask(now, { near, second: 0.5, kept: [{ moment: now.staging.statements[now.numbers.get("left")!]!.from, pose }] });
      assert.ok(meets(solved), `step ${step}`);
      near = whole(now, solved);
      const { position } = placePart(now.staging, near, "excavator", "teeth");
      assert.ok(distance(position, { x: start.x + 0.03 * step, y: start.y, z: start.z - 0.04 * step }) <= 5e-3);
      for (const side of ["left", "right"]) assert.ok(distance(placePart(now.staging, near, "excavator", `track-${side}`).position, placePart(staging, pose, "excavator", `track-${side}`).position) <= 5e-4);
    }
    // The house turns and the three hinges draw, each of them by its own part.
    near.bodies[1]!.values.forEach((value, index) => assert.ok(Math.abs(value - pose.bodies[1]!.values[index]!) > 0.1));
  });

  /** A thing of one link that is held at its root. Who carries it carries its 200 grams. */
  const thing = (id: string): IAutoMovieRig => ({
    type: "rig", id,
    links: [{ id, mass: { mass: 0.2, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
  });

  test("a body on held feet lifts a thing that stays in its hand", (): void => {
    const values: readonly IAutoMovieStagingValue[] = [
      ...["left", "right"].flatMap((side) => [{ of: `${side}-thigh`, axis: "x", value: -20 }, { of: `${side}-shank`, value: 40 }, { of: `${side}-foot`, axis: "x", value: -20 }]), { of: "forearm", value: -90 },
    ];
    const stands: IAutoMovieRigidTransform = place(0, 0.58 + 0.84 * Math.cos(20 / DEGREE), 0);
    const build = (at: IAutoMovieRigidTransform, height: number): stateBodies.IStated => stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_LEGGED_RIG, id: "person", place: stands, values }, { rig: thing("cup"), place: at }],
      statements: [
        ...["left", "right"].map((side) => relate(side, frame("ground", "top"), frame("person", `${side}-sole`), { meet: "surfaces" })),
        relate("holds", frame("person", "palm"), frame("cup")), wishFrame({ id: "lifts", rank: 1000, of: frame("cup"), hold: { y: height } }),
      ],
    });
    const { staging, pose } = build(place(0, 0, 0), 0);
    const palm: IAutoMovieRigidTransform = placePart(staging, pose, "person", "palm");
    const first = build(palm, palm.position.y);
    const edges = [X, scale(X, -1), Z, scale(Z, -1)].map((normal, index) => ({ normal, most: [0.14, 0.14, 0.2, 0.05][index]! }));
    let near: IAutoMovieResolvedPose = first.pose;
    for (let step: number = 1; step <= 40; ++step) {
      const now = build(palm, palm.position.y + step / 100);
      const solved = ask(now, {
        near, second: 0.5, rounds: 200, kept: [{ moment: now.staging.statements[now.numbers.get("left")!]!.from, pose: first.pose }],
        masses: [{ bodies: Int32Array.of(1), centre: [null, null, null], velocity: null, rank: 300, edges }],
      });
      assert.ok(meets(solved), `step ${step}`);
      near = whole(now, solved);
      const [hand, cup] = [placePart(now.staging, near, "person", "palm"), placePart(now.staging, near, "cup")];
      assert.ok(measureApart(hand, cup) <= 2e-3);
      close(cup.position.y, palm.position.y + step / 100, 1e-3);
      for (const side of ["left", "right"]) assert.ok(distance(placePart(now.staging, near, "person", `${side}-sole`).position, placePart(first.staging, first.pose, "person", `${side}-sole`).position) <= 5e-4);
    }
  });

  test("a body on four held feet takes a thing to the side with the end of a fifth chain", (): void => {
    const hinge = (id: string, parent: string, z: number): IAutoMovieRigJoint => ({
      id, parent, child: id, frame: place(0, 0, z),
      motion: { type: "axes", axes: [{ id: "flex", motion: "turn", direction: X, range: { least: -60, most: 60 }, rest: 0 }, { id: "side", motion: "turn", direction: Y, range: { least: -50, most: 50 }, rest: 0 }] },
    });
    const rig: IAutoMovieRig = {
      ...FOUR_LEGGED_RIG,
      links: [...FOUR_LEGGED_RIG.links, { id: "neck", mass: null, solids: [] }, { id: "head", mass: null, solids: [] }],
      joints: [...FOUR_LEGGED_RIG.joints!, hinge("neck", "chest", 0.5), hinge("head", "neck", 0.6)],
      sites: [...FOUR_LEGGED_RIG.sites!, { id: "mouth", surface: { type: "point" }, material: "horn", on: { type: "link", id: "head", frame: place(0, 0, 0.4) } }],
    };
    const hooves: readonly string[] = ["fore-left", "fore-right", "hind-left", "hind-right"];
    const build = (side: number): stateBodies.IStated => stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig, id: "horse", place: place(0, 1.6, 0) }, { rig: thing("stick"), place: place(0, 1.6, 2.5) }],
      statements: [
        ...hooves.map((name) => relate(name, frame("ground", "top"), frame("horse", `${name}-hoof`), { meet: "surfaces" })),
        relate("holds", frame("horse", "mouth"), frame("stick")), wishFrame({ id: "takes", rank: 1000, of: frame("stick"), hold: { x: side } }),
      ],
    });
    const first = build(0);
    let near: IAutoMovieResolvedPose = first.pose;
    for (let step: number = 1; step <= 15; ++step) {
      const now = build(step / 50);
      const solved = ask(now, { near, second: 0.5, rounds: 200, kept: [{ moment: now.staging.statements[now.numbers.get("fore-left")!]!.from, pose: first.pose }] });
      assert.ok(meets(solved), `step ${step}`);
      near = whole(now, solved);
      close(placePart(now.staging, near, "stick").position.x, step / 50, 1e-3);
      assert.ok(measureApart(placePart(now.staging, near, "horse", "mouth"), placePart(now.staging, near, "stick")) <= 2e-3);
      for (const name of hooves) assert.ok(distance(placePart(now.staging, near, "horse", `${name}-hoof`).position, placePart(first.staging, first.pose, "horse", `${name}-hoof`).position) <= 5e-4);
    }
  });

  test("a part without a pose begins at rest, and a freedom without a cost costs one", (): void => {
    const stated = reachTo([0.45, 0.8]);
    const placed = AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near: { bodies: [] } }));
    assert.ok(placed.success);
    assert.deepEqual(placed.warnings?.map(({ kind }) => kind), ["missing"]);
    assert.deepEqual(placed.value, ask(reachTo([0.45, 0.8], [0, 0, 0])));
    for (const costs of [[1, 1], [1, 0, 1]]) {
      const answer = AutoMovieKinematicsPoseSolve.solve(askPose(stated, { costs: Float64Array.from(costs) }));
      assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["conflict"]);
      assert.deepEqual(answer.value, ask(stated));
    }
  });

  test("a wheel on the ground turns where its axle is led, and leads its axle where it is turned", (): void => {
    const [radius, way]: readonly [number, number] = [0.25, 0.1];
    const turn: number = -(way / radius) * DEGREE;
    const free = { type: "open" } as const;
    const wheel = (kind: "cylinder" | "sphere", first: boolean, x: number, hub: number): stateBodies.IStated => stateBodies({
      bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: drawWheel({ kind, radius }), place: place(x, radius, 0), values: [{ of: "hub", value: hub }] }],
      statements: [relate("rolls", first ? frame("cart", "tread") : frame("ground", "top"), first ? frame("ground", "top") : frame("cart", "tread"), {
        meet: "surfaces", hold: { turnX: free, turnY: free, turnZ: free },
      })],
    });
    // The site stands at the middle of the wheel, and its +X lies along the axis.
    const laid: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) {
      const rolledOf = (stated: stateBodies.IStated): Asked => ({ second: 0.5, rolled: [{ statement: stated.numbers.get("rolls")!, at: place(0, radius, 0, laid), slip: [0, 0] }] });
      const led: stateBodies.IStated = wheel(kind, first, way, 0);
      const followed = ask(led, { ...rolledOf(led), costs: Float64Array.of(1e8, 1e8, 1e8, 1e8, 1e8, 1e8, 1) });
      assert.ok(meets(followed), `${kind} ${first}`);
      // The way is met within a tenth of its tolerance.
      close(valuesOf(followed, 1)[0]!, turn, (1e-4 / radius) * DEGREE, kind);
      const turned: stateBodies.IStated = wheel(kind, first, 0, turn);
      const driven = ask(turned, { ...rolledOf(turned), costs: Float64Array.of(1, 1, 1, 1e8, 1e8, 1e8, 1e8) });
      const { position } = driven.pose.bodies.find(({ body }) => body === 1)!.root;
      assert.ok(meets(driven) && distance(position, { x: way, y: radius, z: 0 }) < 2e-4, `${kind} ${first} ${position.x}`);

      // Where it begins to touch it has not slipped, and from there on its speeds already belong to each other.
      const begun: stateBodies.IStated = wheel(kind, first, 0, 0);
      const near: IAutoMovieResolvedPose = { bodies: begun.pose.bodies.map((one) => ({
        ...one, velocity: { linear: one.body === 1 ? scale(X, 0.8) : scale(X, 0), angular: scale(X, 0) }, rates: new Float64Array(one.values.length),
      })) };
      const { rates, velocity } = ask(begun, { near, costs: Float64Array.of(1e8, 1e8, 1e8, 1e8, 1e8, 1e8, 1) }).pose.bodies.find(({ body }) => body === 1)!;
      close(rates![0]!, (-0.8 / radius) * DEGREE, 0.02, kind);
      close(velocity!.linear.x, 0.8, 1e-4);
    }
  });

  test("a wish that cannot be read takes nothing from the others", (): void => {
    const sound = reachTo([0.45, 0.8]);
    const both: stateBodies.IStated = stateBodies({
      bodies: [{ rig: plane(LENGTHS), fixed: true, values: joints(BASE) }],
      statements: [
        wishFrame({ id: "asked", of: frame("plane", "tip"), hold: { y: 0.45, z: 0.8 } }),
        { type: "goal", id: "kept", when: { type: "moment", at: { type: "instant", id: "start" } }, aim: { type: "measure", measure: { type: "angle", a: frame("plane"), axisA: X, b: frame("plane", "tip"), axisB: X, about: X }, within: { least: 0, most: 0 } } },
      ],
    });
    const answer = AutoMovieKinematicsPoseSolve.solve(askPose(both));
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["undecided"]);
    assert.deepEqual(answer.value.pose, ask(sound).pose);
    assert.ok(meets(answer.value));
  });

  test("bind({ kept: true }) reuses rig layout and settled pose for zero-round rate reads, invalidates on edits and matches plain solve", (): void => {
    const stated = reachTo([0.45, 0.8]);
    const baseProps = askPose(stated);
    const bound = AutoMovieKinematicsPoseSolve.bind({ kept: true });

    // Count rig.links reads via Proxy on the rig to verify preparePoseRig layout reuse across calls.
    let linkReadsPlain: number = 0;
    let linkReadsBound: number = 0;
    const spyStaging = (counter: () => void): IAutoMovieResolvedStaging => ({
      ...baseProps.staging,
      bodies: baseProps.staging.bodies.map((b) => ({
        ...b,
        rig: new Proxy(b.rig, {
          get(target, prop, receiver) {
            if (prop === "couplings") counter();
            return Reflect.get(target, prop, receiver);
          },
        }),
      })),
    });
    const plainStaging = spyStaging(() => { ++linkReadsPlain; });
    const boundStaging = spyStaging(() => { ++linkReadsBound; });

    const plain1 = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...baseProps, staging: plainStaging }));
    const plain2 = acceptStaged(AutoMovieKinematicsPoseSolve.solve({
      ...baseProps, staging: plainStaging, former: plain1.pose, rounds: 0,
    }));
    const bound1 = acceptStaged(bound({ ...baseProps, staging: boundStaging }));
    const bound2 = acceptStaged(bound({
      ...baseProps, staging: boundStaging, former: bound1.pose, rounds: 0,
    }));
    assert.deepEqual(bound1.pose, plain1.pose);
    assert.deepEqual(bound2.pose, plain2.pose);
    assert.equal(bound2.rounds, 0);
    // Bound solver caches preparePoseRig per rig reference and reuses the settled state on rounds: 0.
    assert.ok(linkReadsBound < linkReadsPlain, `bound ${linkReadsBound} < plain ${linkReadsPlain}`);

    // Changing side, second, or costs invalidates the cached pose state and matches fresh plain solve.
    for (const edit of [
      { side: "left" as const },
      { second: 0.5 },
      { costs: Float64Array.of(2, 1, 1) },
    ]) {
      const editedBound = acceptStaged(bound({ ...baseProps, staging: boundStaging, ...edit }));
      const editedPlain = acceptStaged(AutoMovieKinematicsPoseSolve.solve({ ...baseProps, staging: plainStaging, ...edit }));
      assert.deepEqual(editedBound.pose, editedPlain.pose);
    }
    // Restoring original inputs matches initial plain solve.
    const restored = acceptStaged(bound({ ...baseProps, staging: boundStaging }));
    assert.deepEqual(restored.pose, plain1.pose);
  });
});
