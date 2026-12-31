import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve, IAutoMovieStagingCoupling, IAutoMovieStagingCouplingMember, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import type { ISampled } from "../least-work/ISampled";
import { poseStatement } from "../least-work/poseStatement";
import { weighRows } from "../least-work/weighRows";
import { createContext } from "../motion-measuring/createContext";
import { readState } from "../pose-solve/readState";
import { solvePose } from "../pose-solve/solvePose";
import { stateProblem } from "../pose-solve/stateProblem";
import { measureStatement } from "../statement-measuring/measureStatement";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { stateBodies } from "../test/stateBodies";
import { followTie } from "./followTie";
import { prepareTieGround } from "./prepareTieGround";
import { sampleTie } from "./sampleTie";
import { tieFaults } from "./tieFaults";

describe("A coupling that a staging states", (): void => {
  const during = { type: "interval", from: { type: "instant", id: "start" }, to: null } as const;
  const wheel = drawChain("wheel", [{ length: 0.5 }]);
  const turnOf = (body: string): IAutoMovieStagingCouplingMember => ({ type: "coordinate", coordinate: { body, of: "joint-1" } });
  const couple = (tie: IAutoMovieStagingCoupling["tie"]): IAutoMovieStagingStatement => ({ type: "coupling", id: "tied", during, tie });
  const difference = (factor: number) => ({
    type: "sum" as const, terms: [{ coordinate: turnOf("drive"), factor: 1 }, { coordinate: turnOf("driven"), factor: 0 - factor }], range: { least: 0, most: 0 },
  });
  /** The two wheels, the first of which stands at 30 degrees, with the tie as the only thing asked. */
  const askTied = (tie: IAutoMovieStagingCoupling["tie"], value: number = 30) => {
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ id: "drive", rig: wheel, fixed: true, values: [{ of: "joint-1", value }] }, { id: "driven", rig: wheel, fixed: true }], statements: [couple(tie)],
    });
    return askPose(stated, { part: { statements: Int32Array.of(stated.numbers.get("tied")!), unknowns: stated.unknowns, after: new Int32Array() } });
  };
  /** A movement of stated curves, as whatever checks one reads it. */
  const play = (props: Omit<playStated.IProps, "end">, end: number = 4): { readonly movement: AutoMovieKinematicsBaseChecking.IProps; readonly number: number } => {
    const { staging, schedule, motion, numberOf } = playStated({ ...props, end });
    return {
      number: numberOf("tied"),
      movement: {
        staging, schedule, pieces: createContext({ staging, schedule, motion }, null).pieces, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
        masses: [], clearances: [], wanted: [], interval: { start: 0, end }, last: null,
      },
    };
  };
  const sample = ({ movement, number }: ReturnType<typeof play>, second: number): ISampled => {
    const seen: ISampled | string = sampleTie(movement, number, followTie(movement, number), second, "right");
    assert.ok(typeof seen !== "string", `${second}: ${seen as string}`);
    return seen;
  };
  /** What a tie remembers at a second, asked of a new reader that goes no further than there. */
  const remember = (
    { movement, number }: ReturnType<typeof play>,
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsStatementMeasuring.ITied => {
    const tied = followTie(movement, number, undefined, second)!(second, side);
    assert.ok(typeof tied !== "string", `${second}: ${tied as string}`);
    return tied;
  };

  test("a pawl catches a turn of the difference between two rising wheels inside one picture", (): void => {
    // The difference is 24 u (1 - u) for u = t / end. Neither wheel turns back.
    for (const end of [0.01, 2, 4]) {
      const { movement, number } = play({
        bodies: [
          { id: "drive", rig: wheel, fixed: true, values: { "joint-1": [0, 24 / end] } },
          { id: "driven", rig: wheel, fixed: true, values: { "joint-1": [0, 0, 12 / end ** 2] } },
        ],
        statements: [couple({ ...difference(2), oneWay: { toward: "greater", pitch: 5 } })],
      }, end);
      let reads: number = 0;
      const pieces = movement.pieces.map((piece) => ({
        ...piece, get still(): Float64Array { ++reads; return piece.still; },
      }));
      const follow = followTie({ ...movement, pieces }, number)!;
      assert.ok(reads <= 4, `${end} s needed ${reads} body poses`);
      for (const [share, caught] of [[0.9, 5], [0.1, 0], [0.4, 5]] as const) {
        const tied = follow(share * end, "left");
        assert.ok(typeof tied !== "string");
        assert.equal(tied.state.caught, caught);
        assert.equal(remember({ movement, number }, share * end, "right").state.caught, caught);
      }
    }
  });

  test("a directional pawl catches a root translation that returns inside a picture", () => {
    const played = play({
      bodies: [{ id: "bolt", rig: wheel, fixed: true }, { id: "nut", rig: wheel, place: [0, [0, 2400, -240000], 0] }],
      statements: [
        { type: "relation", id: "threaded", during, meet: "frames", a: { type: "body", body: "bolt" }, b: { type: "body", body: "nut" }, hold: { y: { type: "open" } } },
        couple({ type: "sum", range: { least: 0, most: 0 }, oneWay: { toward: "greater", pitch: 5 },
          terms: [{ coordinate: { type: "direction", relation: "threaded", direction: "y" }, factor: 1 }] }),
      ],
    }, 0.01);
    assert.equal(remember(played, 0.009, "left").state.caught, 5);
  });

  test.each([4, 8])("a table peak and a product catch across %i seeks inside one picture", (count) => {
    const end = 0.01;
    for (const product of [false, true]) {
      const term = product
        ? { times: turnOf("driven") }
        : { table: { rows: [{ at: 0, value: 0 }, { at: 3, value: 6 }, { at: 10, value: 0 }] } };
      const played = play({
        bodies: [
          { id: "drive", rig: wheel, fixed: true, values: { "joint-1": [0, 10 / end] } },
          { id: "driven", rig: wheel, fixed: true, values: { "joint-1": [2.4, -2.4 / end] } },
        ],
        statements: [couple({
          type: "sum", terms: [{ coordinate: turnOf("drive"), factor: 1, ...term }],
          range: { least: 0, most: 0 }, oneWay: { toward: "greater", pitch: 5 },
        })],
      }, end);
      const follow = followTie(played.movement, played.number)!;
      for (let i = 0; i < count; ++i) {
        const time = end * (0.8 + 0.2 * i / count);
        const tied = follow(time, "left");
        assert.ok(typeof tied !== "string");
        assert.equal(tied.state.caught, 5, product ? "product" : "table");
        assert.equal(remember(played, time, "right").state.caught, 5);
      }
    }
  });

  test("a descending pawl takes earlier teeth but never the jump at the queried knot", (): void => {
    const jump: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.005, 0.01),
      coefficients: Float64Array.of(0, -4000, 0, 0, -35, 0, 0, 0),
    };
    for (const pitch of [5, undefined]) {
      const played = play({
        bodies: [{ id: "drive", rig: wheel, fixed: true, values: { "joint-1": [0] } }, { id: "driven", rig: wheel, fixed: true }],
        statements: [couple({ ...difference(1), oneWay: { toward: "smaller", ...(pitch && { pitch }) } })],
      }, 0.01);
      const stepped = {
        number: played.number,
        movement: {
          ...played.movement,
          pieces: played.movement.pieces.map((piece) =>
            piece.body === 0 ? { ...piece, coordinates: [jump] } : piece),
        },
      };
      for (const side of ["left", "right"] as const) {
        assert.equal(remember(stepped, 0.005, side).state.caught, pitch ? -15 : -20);
        assert.equal(remember(stepped, 0.006, side).state.caught, -35);
      }
    }
  });

  test("two bodies share the way to the nearest pose that keeps it", (): void => {
    const { bodies } = acceptStaged(solvePose(askTied(difference(2)))).pose;
    // The least sum of squares of (a - 30) and b with a = 2 b.
    [24, 12].forEach((wanted, body) => assert.ok(Math.abs(bodies[body]!.values[0]! - wanted) < 0.1, `${body}: ${bodies[body]!.values[0]}`));
  });

  test("a table has the slope of each side at one of its rows", (): void => {
    const problem = stateProblem(askTied({
      type: "table", leader: turnOf("drive"), follower: turnOf("driven"), rows: [{ leader: -170, follower: -170 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }],
    }, 0));
    const [row] = readState(problem, problem.props.near).rows.flat();
    assert.equal(row!.along!(Float64Array.of(-1, 0)), null);
    const [falling, growing] = [row!.change, row!.along!(Float64Array.of(1, 0))!];
    assert.ok(Math.abs(falling[0]! + falling[1]!) < 1e-6 * falling[1]!);
    assert.ok(Math.abs(growing[0]! + 0.2 * growing[1]!) < 1e-6 * growing[1]!);
  });

  test("one that binds for a while keeps what it finds where it engages", (): void => {
    const drive = [0, 40] as const;
    const played = play({
      bodies: [{ id: "drive", rig: wheel, fixed: true, values: { "joint-1": drive } }, { id: "driven", rig: wheel, fixed: true }],
      statements: [couple({ ...difference(1), at: "engaged", while: [{ coordinate: turnOf("drive"), range: { least: 40, most: 80 } }] })],
    });
    const { movement, number } = played;
    for (const second of [0.5, 3]) assert.equal(sample(played, second).weight, 0);
    // It engages at 1 s and 40 degrees, and the drive has gone 20 degrees on.
    assert.ok(Math.abs(sample(played, 1.5).remains - 20) < 0.2);
    const { state } = remember(played, 1.5, "left");
    assert.ok(state.engaged && Math.abs(state.at - 40) < 0.2);

    const { faults, missing } = tieFaults(movement, number, followTie(movement, number), { start: 0, end: 4 });
    assert.equal(missing, null);
    assert.equal(faults.length, 1);
    const { start, end } = faults[0]!.interval;
    assert.ok(start > 0.9 && start < 1.1 && end > 1.9 && end < 2.1);
  });

  test("a short engagement and a release and return survive between two pictures", (): void => {
    const hub = drawChain("hub", [{ length: 0.1 }]);
    const lever = drawChain("lever", [{ length: 3, direction: { x: 0, y: 0, z: 1 } }, { length: 1 }]);
    const given = (drive: readonly number[]) => play({
      bodies: [
        { id: "drive", rig: hub, fixed: true, values: { "joint-1": drive } },
        { id: "driven", rig: lever, fixed: true, values: { "joint-1": [0, 1] } },
      ],
      statements: [couple({
        ...difference(1), at: "engaged",
        while: [{ coordinate: turnOf("drive"), range: { least: 0.2, most: 0.8 } }],
      })],
    }, 0.04);
    const follow = (played: ReturnType<typeof play>, second: number) => remember(played, second, "right");
    const linear = given([0, 40]);
    assert.equal(follow(linear, 0.005).state.engaged, false);
    const held = follow(linear, 0.01);
    assert.ok(held.state.engaged);
    assert.ok(Math.abs(held.state.at - 0.195) < 1e-12);
    assert.equal(follow(linear, 0.025).state.engaged, false);
    const tied = followTie(linear.movement, linear.number)!;
    assert.deepEqual(tied(0.01, "right"), held);
    const nominal = tieFaults(linear.movement, linear.number, tied, { start: 0, end: 0.02 });
    assert.ok(nominal.faults.some(({ worst }) => worst !== null && worst > 0.005 && worst <= 0.02));
    assert.equal(nominal.faults[0]!.worst, 0.02);
    const faults = tieFaults(linear.movement, linear.number, tied, { start: 0, end: 0.03 });
    // The drive leaves the range at 0.02 s and turns through the angular tolerance of 0.1 degrees in 0.0025 s.
    assert.equal(faults.faults.length, 1);
    const { worst } = faults.faults[0]!;
    assert.ok(worst !== null && worst > 0.02 && worst <= 0.02 + 0.1 / 40, `${worst}`);
    const curved = given([0.5, 100, -5000]);
    assert.equal(follow(curved, 0.01).state.engaged, false);
    const again = follow(curved, 0.019);
    // The descending quadratic meets 0.8 at (100 + sqrt(4000)) / 10000 seconds.
    const second: number = (100 + Math.sqrt(4000)) / 10000;
    assert.ok(again.state.engaged && Math.abs(again.state.at - (0.8 - second)) < 1e-10);
    const jump: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.01, 0.02, 0.04),
      coefficients: Float64Array.of(0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0),
    };
    const stepped = {
      number: linear.number,
      movement: {
        ...linear.movement,
        pieces: linear.movement.pieces.map((piece) =>
          piece.body === 0 ? { ...piece, coordinates: [jump] } : piece),
      },
    };
    // The first stretch reverses before the query. Its whole cubic decides both crossings.
    const early = followTie(curved.movement, curved.number, undefined, 0.019)!;
    assert.deepEqual(early(0.019, "right"), again);
    let reads: number = 0;
    const coefficients = new Float64Array(4 * 64);
    const many: IAutoMovieStagedCurve = {
      ...jump,
      times: Float64Array.from({ length: 65 }, (_, i) => i * 0.04 / 64),
      get coefficients() { ++reads; return coefficients; },
    };
    const longer = {
      ...linear.movement,
      pieces: linear.movement.pieces.map((piece) =>
        piece.body === 0 ? { ...piece, coordinates: [many] } : piece),
    };
    const short = followTie(longer, linear.number, undefined, 0.0005)!;
    const before = reads;
    const single = {
      ...longer,
      pieces: linear.movement.pieces.map((piece) =>
        piece.body === 0 ? { ...piece, coordinates: [{ ...jump, times: Float64Array.of(0, 0.04),
          get coefficients() { ++reads; return coefficients.subarray(0, 4); },
        }] } : piece),
    };
    followTie(single, linear.number, undefined, 0.0005);
    const one = reads - before;
    const whole = followTie(longer, linear.number)!;

    assert.deepEqual(short(0.0005, "right"), whole(0.0005, "right"));
    assert.equal(before, one, JSON.stringify({ before, one }));
    const once = followTie(stepped.movement, stepped.number)!;
    for (const at of [0.015, 0.01, 0.019, 0.02, 0.021, 0.005]) {
      const answer = follow(stepped, at);
      assert.deepEqual(once(at, "right"), answer);
      assert.deepEqual(followTie(stepped.movement, stepped.number, undefined, at)!(at, "right"), answer);
      assert.equal(answer.state.engaged, at > 0.01 && at < 0.02);
      if (answer.state.engaged) assert.equal(answer.state.at, 0.49);
    }
    const standing: AutoMovieKinematicsBaseChecking.IProps = {
      ...linear.movement, pieces: linear.movement.pieces.filter(({ body }) => body !== 1),
    };
    assert.equal(follow({ ...linear, movement: standing }, 0.01).state.at, 0.2);
    const nowhere = followTie({
      ...standing,
      staging: {
        ...standing.staging,
        bodies: standing.staging.bodies.map((body, index) =>
          index === 1 ? { ...body, start: null } : body),
      },
    }, linear.number, undefined, 0.01)!;
    assert.equal(typeof nowhere(0.01, "right"), "string");
  });

  test("a remembered tie rereads its beginning on an earlier edit and undo", (): void => {
    const { movement, number } = play({
      bodies: [{ id: "drive", rig: wheel, fixed: true }, { id: "driven", rig: wheel, fixed: true }],
      statements: [couple({
        ...difference(1), at: "engaged",
        while: [{ coordinate: turnOf("drive"), range: { least: 10, most: 30 } }],
      })],
    }, 3);
    let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
    // Both paths are at 20 degrees and at rest for the entire question.
    // One engaged earlier at 15 degrees and has since moved five degrees.
    for (const entry of [20, 15, 15, 20]) {
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3),
        coefficients: Float64Array.of(0, 0, 0, 0, entry, 0, 0, 0, 20, 0, 0, 0),
      };
      const props: AutoMovieKinematicsBaseChecking.IProps = {
        ...movement, interval: { start: 2.5, end: 2.5 },
        pieces: movement.pieces.map((one) => one.body === 0 ? { ...one, coordinates: [curve] } : one),
      };
      const remembered = remember({ movement: props, number }, 2.5, "right");
      assert.ok(remembered.state.engaged);
      assert.equal(remembered.state.at, entry);
      const fresh = AutoMovieKinematicsBaseChecking.check(props);
      const next = AutoMovieKinematicsBaseChecking.check({ ...props, last });
      assert.deepEqual(next, fresh);
      const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(next);
      const missed = checked.violations.filter((one) => one.statement === number);
      assert.equal(missed.length, entry === 20 ? 0 : 1);
      if (entry === 15) assert.ok(Math.abs(Math.abs(missed[0]!.remains.value) - 5) < 1e-9);
      last = { ...props, checked };
    }
  });

  test("a prepared tie and a fresh query remember the same side across frame seeks", (): void => {
    const { movement, number } = play({
      bodies: [
        { id: "drive", rig: wheel, fixed: true },
        { id: "driven", rig: drawChain("lever", [{ length: 3, direction: { x: 0, y: 0, z: 1 } }]),
          fixed: true, values: { "joint-1": [0, 1] } },
      ],
      statements: [couple({
        ...difference(2), at: "engaged",
        while: [{ coordinate: turnOf("drive"), range: { least: 10, most: 20 } }],
      })],
    }, 1);
    const jump: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.4, 0.8, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 15, 0, 0, 0, 0, 0, 0, 0),
    };
    const props = {
      ...movement,
      pieces: movement.pieces.map((one) => one.body === 0 ? { ...one, coordinates: [jump] } : one),
    };
    const read = followTie(props, number)!;
    const frames = Array.from({ length: 31 }, (_, i) => i / 30);
    for (const second of [...frames, ...frames.reverse(), 0.8, 0.4, 0.5])
      for (const side of ["left", "right"] as const) {
        const expected = remember({ movement: props, number }, second, side);
        assert.deepEqual(read(second, side), expected);
        // A tie remembers the pose strictly before a query. It starts binding
        // just after the jump, through the incoming side of the release.
        const holds = second > 0.4 && (second < 0.8 || (second === 0.8 && side === "left"));
        assert.equal(expected.state.engaged, holds);
        if (holds) assert.ok(Math.abs(expected.state.at - 14.2) < 1e-12);
      }
  });

  test("a turn between two frames counts on beyond half a turn", (): void => {
    const times: Float64Array = Float64Array.from({ length: 9 }, (_, index) => index / 2);
    const coefficients: Float64Array = new Float64Array(4 * 4 * 8);
    // A quarter turn each second about the axis of the thread, so half of that for the quaternion.
    const speed: number = Math.PI / 4;
    for (let piece: number = 0; piece < 8; ++piece) {
      const [from, to] = [speed * times[piece]!, speed * times[piece + 1]!];
      const parts = [[0, 0, 0, 0], [AutoMovieGeometryMath.sin(from), speed * AutoMovieGeometryMath.cos(from), AutoMovieGeometryMath.sin(to), speed * AutoMovieGeometryMath.cos(to)], [0, 0, 0, 0], [AutoMovieGeometryMath.cos(from), -speed * AutoMovieGeometryMath.sin(from), AutoMovieGeometryMath.cos(to), -speed * AutoMovieGeometryMath.sin(to)]];
      parts.forEach(([a, b, c, d], axis) => AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * (4 * piece + axis), 0.5, a!, b!, c!, d!));
    }
    const attitude: IAutoMovieStagedCurve = { kind: "attitude", width: 4, times, coefficients };
    const thread = (advance: number): ReturnType<typeof play> => play({
      bodies: [{ id: "bolt", rig: wheel, fixed: true }, { id: "nut", rig: wheel, attitude, place: [0, [0, advance / 4], 0] }],
      statements: [
        {
          type: "relation", id: "threaded", during, meet: "frames", a: { type: "body", body: "bolt" }, b: { type: "body", body: "nut" },
          hold: { y: { type: "open" }, turnY: { type: "open" } },
        },
        couple({
          type: "sum", range: { least: 0, most: 0 },
          terms: [{ coordinate: { type: "direction", relation: "threaded", direction: "y" }, factor: 1 }, { coordinate: { type: "direction", relation: "threaded", direction: "turnY" }, factor: -0.01 / 360 }],
        }),
      ],
    });
    for (const second of [1, 2.5, 3.75]) assert.ok(sample(thread(0.01), second).weight <= 1, `${second}`);
    // Without an advance three quarters of a turn are missing at 3 s.
    assert.ok(Math.abs(sample(thread(0), 3).remains + 0.0075) < 1e-4);
  });

  test("reuses one prepared invariant tie ground across repeated followTie and sampleTie calls with exact measureStatement parity", (): void => {
    const played = play({
      bodies: [
        { id: "drive", rig: wheel, fixed: true, values: { "joint-1": [0, 40] } },
        { id: "driven", rig: wheel, fixed: true, values: { "joint-1": [0, 10] } },
      ],
      statements: [
        couple({
          ...difference(1),
          at: "engaged",
          while: [{ coordinate: turnOf("drive"), range: { least: 40, most: 80 } }],
        }),
      ],
    });
    const { movement, number } = played;
    const prepared = prepareTieGround(movement.staging, number);
    assert.ok(prepared !== null);
    const followed = followTie(movement, number, prepared);
    assert.ok(followed !== null);
    assert.equal(followed.ground, prepared, "followTie must retain the once-prepared ITieGround");

    for (const second of [0.25, 1.0, 1.5, 2.0, 3.0]) {
      const fast = sampleTie(movement, number, followed, second, "right");
      assert.ok(typeof fast !== "string");

      const stood = poseStatement(movement, number, second, "right");
      assert.ok(typeof stood !== "string");
      const tied = followed(second, "right");
      assert.ok(typeof tied !== "string");
      const reference = measureStatement({
        staging: movement.staging,
        statement: number,
        ...stood,
        second,
        side: "right",
        seconds: movement.schedule.seconds,
        ways: [],
        moved: [],
        tied: [tied],
        solids: null,
        bases: null,
        unknowns: [],
        tracks: movement.tracks ?? [],
      });
      assert.equal(reference.success, true);
      const refSampled = weighRows(
        second,
        reference.value.rows.map(({ rate, ...row }, idx) => ({
          ...row,
          change: reference.value.drift?.[idx] ?? null,
          leastRate: rate,
          mostRate: rate,
        })),
      );
      assert.deepEqual(fast, refSampled, `bit-exact parity at ${second}s`);
    }

    // A sample reads each member once, for what the tie remembers and for its law.
    let reads: number = 0;
    const counted = {
      ...movement,
      pieces: movement.pieces.map((piece) => ({
        ...piece,
        coordinates: piece.coordinates.map((curve) => curve && {
          kind: curve.kind, width: curve.width, times: curve.times,
          get coefficients(): Float64Array {
            ++reads;
            return curve.coefficients;
          },
        }),
      })),
    };
    const countOf = (read: () => unknown): number => {
      reads = 0;
      read();
      return reads;
    };
    const follows = followTie(counted, number, prepared);
    const once: number = countOf(() => poseStatement(counted, number, 1.5, "right"));
    assert.ok(once > 0);
    assert.equal(countOf(() => sampleTie(counted, number, follows, 1.5, "right")), once);

    // Missing tie memory when `followed` is null on a stateful tie must return the exact same error reason as `measureStatement`.
    const missingFast = sampleTie(movement, number, null, 1.5, "right", prepared);
    assert.equal(typeof missingFast, "string");
    const stoodMissing = poseStatement(movement, number, 1.5, "right");
    assert.ok(typeof stoodMissing !== "string");
    const missingRef = measureStatement({
      staging: movement.staging,
      statement: number,
      ...stoodMissing,
      second: 1.5,
      side: "right",
      seconds: movement.schedule.seconds,
      ways: [],
      moved: [],
      tied: [],
      solids: null,
      bases: null,
      unknowns: [],
      tracks: [],
    });
    assert.equal(missingRef.success, false);
    assert.equal(missingFast, missingRef.errors[0]!.reason);

    // Stateless coupling (`followTie === null`) shares a single prepared ground across `tieFaults` and `sampleTie`.
    const stateless = play({
      bodies: [
        { id: "drive", rig: wheel, fixed: true, values: { "joint-1": [0, 20] } },
        { id: "driven", rig: wheel, fixed: true, values: { "joint-1": [0, 5] } },
      ],
      statements: [couple(difference(1))],
    });
    assert.equal(followTie(stateless.movement, stateless.number), null);
    const statelessGround = prepareTieGround(stateless.movement.staging, stateless.number);
    assert.ok(statelessGround !== null);
    const s1 = sampleTie(stateless.movement, stateless.number, null, 2.0, "right", statelessGround);
    assert.ok(typeof s1 !== "string");
    assert.ok(Math.abs(s1.remains - 30) < 1e-6);
    const { faults, missing } = tieFaults(stateless.movement, stateless.number, null, { start: 0, end: 4 }, statelessGround);
    assert.equal(missing, null);
    assert.ok(faults.length >= 1);
  });
});
