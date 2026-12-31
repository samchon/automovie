import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingBody,
  IAutoMovieStagingRelation,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareUnitStep } from "../approach-laying/prepareUnitStep";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { foldAll } from "../leg-solving/foldAll";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { liftStage } from "../test/trial/liftStage";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { liftOverEdges } from "./liftOverEdges";
import { openForLift } from "./openForLift";

type IStage = Parameters<typeof liftStage>[0];
const TOLERANCE: number = TRIAL_SETTING.tolerance.distance;

/** A cord along X at the height of the ground, with a spot in its middle, on a post that stands turned about X. */
const lineOf = (turn: number): NonNullable<IStage["on"]> => ({
  site: "spot",
  body: placeBody("line", {
    type: "rig", id: "line", materials: [{ id: "stuff" }], links: [{ id: "post", mass: null, solids: [] }],
    loose: [{
      type: "cord", id: "cord", material: "stuff", fixed: [{ link: "post", points: Uint32Array.of(0, 2) }], closed: false, radius: 0.01,
      density: 0.2, stretch: null, bend: 0, twist: 0, rest: Float64Array.of(-1, 0, 0, 0, 0, 0, 1, 0, 0),
    }],
    sites: [{ id: "spot", on: { type: "loose", id: "cord", points: [{ index: 1, weight: 1 }] }, surface: { type: "point" } }],
  }, { place: { position: TRIAL_ORIGIN.position, rotation: turnBy("x", turn) } }, true),
});

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

interface ILifted {
  readonly laid: ReturnType<typeof liftOverEdges>;
  readonly lifted: IMovement["pieces"];
  readonly solves: number;
  readonly before: (second: number) => IMoving;
  readonly after: (second: number, side?: "left" | "right") => IMoving;
}

/** A step from 0 to 1 over one second, as cubics between its own times. */
type IStep = Pick<IAutoMovieStagedCurve, "times" | "coefficients">;

/** The step `3 u^2 - 2 u^3` of a keyed base, written with one more knot at 0.6 s. The motion is the same. */
const CUT_STEP: IStep = { times: Float64Array.of(0, 0.6, 1), coefficients: Float64Array.of(0, 0, 3, -2, 0.648, 1.44, -0.6, -2) };

/** Lower the pad from the height of its key at 2 s to the ground at 3 s along a step. */
const descend = (curve: IAutoMovieStagedCurve, { times, coefficients }: IStep): IAutoMovieStagedCurve => {
  const from: number = curve.times.indexOf(2);
  assert.ok(from >= 0 && curve.times[from + 1] === 3 && curve.width === 1);
  const height: number = curve.coefficients[4 * from]!;
  return {
    ...curve,
    times: Float64Array.of(...curve.times.subarray(0, from), ...Array.from(times, (second) => 2 + second), ...curve.times.subarray(from + 2)),
    coefficients: Float64Array.of(
      ...curve.coefficients.subarray(0, 4 * from),
      ...Array.from(coefficients, (one, index) => (index % 4 === 0 ? height : 0) - height * one),
      ...curve.coefficients.subarray(4 * (from + 1)),
    ),
  };
};

const lift = <Value>(props: IStage, work: (lifted: ILifted) => Value, descent?: IStep): Value =>
  withTimed(liftStage(props), (timed: ITimed) => {
    const laidBase: Pick<IMovement, "pieces" | "runs"> = valueOf(layBase(timed));
    const body: number = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
    const movement: Pick<IMovement, "pieces" | "runs"> = descent === undefined ? laidBase : {
      ...laidBase,
      pieces: laidBase.pieces.map((part) => part.body !== body ? part : {
        ...part, coordinates: part.coordinates.map((curve, axis) => axis === 1 && curve !== null ? descend(curve, descent) : curve),
      }),
    };
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
    let solves: number = 0;
    const laid = liftOverEdges({
      ...timed,
      passes: {
        ...timed.passes,
        solvePose: (unit, request) => {
          ++solves;
          return timed.passes.solvePose(unit, request);
        },
      },
    }, movement, step);
    const lifted = valueOf(foldAll(timed, movement.pieces, laid.value));
    const face = timed.staging.statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
    const read = (pieces: IMovement["pieces"]) => (second: number, side: "left" | "right" = "left"): IMoving =>
      valueOf(frameMotion(timed, pieces, [face], second, side))[0]!;
    return work({ laid, lifted, solves, before: read(movement.pieces), after: read(lifted) });
  });

describe("The way that keeps clear of a surface just outside a contact", (): void => {
  test.each([16, 32])("a lift leaves %i unrelated poses unread", (count) => {
    const scene = liftStage({ clear: 0.03, way: 0.3 });
    const others = Array.from({ length: count }, (_, i) => {
      const id = "spare" + i;
      return placeBody(id, createBlockRig({
        id, mass: null, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
      }), { place: { ...TRIAL_ORIGIN, position: { x: i + 10, y: 2, z: 0 } } }, true);
    });
    withTimed({ ...scene, bodies: [...scene.bodies, ...others] }, (timed) => {
      const base = valueOf(layBase(timed));
      const body = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
      const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      let unrelated = 0;
      let involved = 0;
      const pieces = base.pieces.map((one) => {
        if (!one.place) return one;
        const place = one.place;
        const spare = timed.staging.bodies[one.body]!.id.startsWith("spare");
        return { ...one, place: { ...place, get coefficients() {
          if (spare) ++unrelated;
          else ++involved;
          return place.coefficients;
        } } };
      });
      const corrections = valueOf(liftOverEdges(timed, { ...base, pieces }, step));
      assert.ok(corrections.length > 0 && involved > 0, JSON.stringify([corrections.length, involved]));
      assert.equal(unrelated, 0);
      const lifted = valueOf(foldAll(timed, pieces, corrections));
      const face = timed.staging.statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
      const at = valueOf(frameMotion(timed, lifted, [face], 2, "right"))[0]!;
      assert.ok(at.at.position.y >= 0.03 - TOLERANCE);
    });
  });

  test.each([
    [0.04, 0, 0.04, 2],
    [0.04, 0, 0.04, 1.75],
    [0.04, 0, 0.02, 2],
    [0.02, 0, 0.04, 2],
    [0.04, 0.04, 0.04, 2],
  ] as const)("the base rises to %d and %d then %d m, with an inside key at %d s", (first, middle, last, at) => {
    const clear = 0.03;
    withTimed(liftStage({ clear, way: 0.3, own: 0.04 }), (timed) => {
      const base = valueOf(layBase(timed));
      const body = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
      const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      const times = Float64Array.of(0, 1, 1.5, at, 2.5, 3, 4);
      const levels = [0, 0, first, middle, last, 0, 0];
      const coefficients = new Float64Array(4 * (times.length - 1));
      for (let i = 1; i < times.length; ++i)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * (i - 1), times[i]! - times[i - 1]!, levels[i - 1]!, 0, levels[i]!, 0);
      const pieces = base.pieces.map((part) => part.body !== body ? part : {
        ...part,
        coordinates: part.coordinates.map((curve, i) => i === 1 && curve ? { ...curve, times, coefficients } : curve),
      });
      const face = timed.staging.statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
      const height = (source: IMovement["pieces"], second: number) =>
        valueOf(frameMotion(timed, source, [face], second, "left"))[0]!.at.position.y;
      near(height(pieces, at), middle, 1e-12, "the original inside key");
      let solves = 0;
      const corrections = valueOf(liftOverEdges({
        ...timed,
        passes: {
          ...timed.passes,
          solvePose: (unit, request) => {
            ++solves;
            return timed.passes.solvePose(unit, request);
          },
        },
      }, { ...base, pieces }, step));
      if (middle > clear) {
        assert.deepEqual(corrections, []);
        assert.equal(solves, 0);
      } else assert.ok(solves > 0);
      const lifted = valueOf(foldAll(timed, pieces, corrections));
      for (let i = 0; i <= 64; ++i) {
        const second = 1.5 + i / 64;
        const y = height(lifted, second);
        assert.ok(y >= clear - TOLERANCE, `${y} m at ${second} s`);
      }
      for (const second of [1, 3]) near(height(lifted, second), 0, 1e-12, "unchanged contact");
    });
  });

  test.each([false, true])("a base key inside the requested lift cannot cancel its height, lands=%s", (lands) => {
    const clear = 0.1;
    withTimed(liftStage({ clear, lands, way: 0.3, own: 0.01 }), (timed) => {
      const movement = valueOf(layBase(timed));
      const body = timed.staging.bodies.findIndex(({ id }) => id === "gantry");
      const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === body));
      const joined: IAutoMovieStagedCurve[] = [];
      const corrections = valueOf(liftOverEdges({
        ...timed, passes: {
          ...timed.passes,
          joinPoses: (props) => {
            const answer = timed.passes.joinPoses(props);
            for (const part of answer.value) {
              const up = part.coordinates[1];
              if (part.body === body && up) joined.push(up);
            }
            return answer;
          },
        },
      }, movement, step));
      const folded = valueOf(foldAll(timed, movement.pieces, corrections));
      const face = timed.staging.statements.find(({ statement }) => statement.type === "relation")!.frames[1]!;
      const second = 2;
      const actual = valueOf(frameMotion(timed, folded, [face], second, "left"))[0]!.at.position.y;
      const compare = (curve: IAutoMovieStagedCurve) => ({
        times: Array.from(curve.times), height: evaluateStagedCurve(curve, second)[0],
      });
      assert.ok(actual >= clear - TOLERANCE, JSON.stringify({
        actual, joined: joined.map(compare),
        corrections: corrections.flatMap((part) => part.body === body && part.coordinates[1] ? [compare(part.coordinates[1])] : []),
      }));
    });
  });

  for (const [clear, way] of [[0.03, 0.6], [0.2, 1.5]] as const)
    test(`it is ${clear} m high from a quarter of the time after one contact to a quarter before the other`, (): void => {
      lift({ clear, way }, ({ laid, before, after }) => {
        assert.ok(laid.success);
        for (let look: number = 0; look <= 200; ++look) {
          const at: number = 1 + look / 100;
          const there: IMoving = after(at);
          near(there.at.position.z, before(at).at.position.z, 1e-6, `the way along at ${at} s`);
          if (at < 1.5 || at > 2.5) continue;
          assert.ok(there.at.position.y >= clear - TOLERANCE, `${there.at.position.y} m at ${at} s`);
        }
      });
    });

  test("both contacts keep their places and speeds, and nothing outside of the gap moves", (): void => {
    lift({ clear: 0.1, way: 1 }, ({ before, after }) => {
      for (const second of [0.5, 1, 3, 3.5]) {
        const [one, other] = [before(second), after(second)];
        near(other.at.position.y, one.at.position.y, 1e-6, `height at ${second} s`);
        near(other.velocity.linear.y, one.velocity.linear.y, 1e-6, `speed at ${second} s`);
      }
    });
  });

  test("one that is lifted on the spot is highest in the middle", (): void => {
    lift({ clear: 0.1, way: 0 }, ({ after }) => {
      near(after(2).at.position.y, 0.1, TOLERANCE, "the middle");
      near(after(2).velocity.linear.y, 0, 1e-6, "its speed there");
      near(after(1.25).at.position.y, 0.05, TOLERANCE, "half of the way up");
    });
  });

  test("one that nothing decides behind the contact stays lifted", (): void => {
    lift({ clear: 0.1, way: 0, lands: false }, ({ after }) => {
      for (const second of [2.6, 3, 4]) near(after(second).at.position.y, 0.1, TOLERANCE, `height at ${second} s`);
    });
  });

  test("over a place on a loose part it is lifted from where the contact has that place", (): void => {
    lift({ clear: 0.1, way: 0, on: lineOf(0) }, ({ laid, after }) => {
      assert.ok(laid.success);
      assert.ok(laid.value.length > 0, JSON.stringify(laid.warnings));
      near(after(2).at.position.y, 0.1, TOLERANCE, "the middle");
      near(after(1).at.position.y, 0, 1e-6, "the contact");
    });
    // The contact leaves every turn open, so the normal is the one of the part itself.
    lift({ clear: 0.1, way: 0, on: lineOf(60) }, ({ laid, after }) => {
      assert.ok(laid.success);
      const { y, z } = after(2).at.position;
      near(y / 2 + (z * Math.sqrt(3)) / 2, 0.1, TOLERANCE, "along its normal");
      near(z / 2 - (y * Math.sqrt(3)) / 2, 0, TOLERANCE, "beside it");
    });
  });

  test("a way that is high enough gets nothing", (): void => {
    // It has gone 0.1 m along only half way, where its base has it at 0.9 m.
    lift({ clear: 0.1, way: 0.2, own: 0.9 }, ({ laid }) => assert.deepEqual(laid, { success: true, value: [] }));
  });

  for (const [scale, height, descent] of [
    [1, 0.075], [2, 0.075], [1, 0.2], [2, 0.2],
    [1, 0.075, CUT_STEP], [2, 0.075, CUT_STEP], [1, 0.2, CUT_STEP], [2, 0.2, CUT_STEP],
  ] as readonly (readonly [number, number, IStep?])[])
    test(`a descending approach clears ${height} m without a second speed peak at scale ${scale}${descent === undefined ? "" : " with its base in two cubics"}`, (): void => {
      const clear: number = height * scale;
      const own: number = 0.35 * scale;
      const approach = { way: 0.08 * scale, own, firstClear: 0, approachFrom: "half",
        ...(height === 0.2 ? { most: own } : {}) };
      lift({ ...approach, clear: 0.02 * scale }, ({ solves, laid }) => {
        assert.equal(solves, 0);
        assert.deepEqual(laid, { success: true, value: [] });
      }, descent);
      lift({ ...approach, clear }, ({ solves, laid, lifted, before, after }) => {
        assert.ok(laid.success);
        assert.equal(solves, 1);
        for (const at of [2, 3]) {
          near(after(at).at.position.y, before(at).at.position.y, 1e-6, "endpoint height");
          near(after(at).velocity.linear.y, 0, 1e-6, "stationary end");
        }
        near(after(2.75).at.position.y, clear, TOLERANCE, "clearance a quarter before landing");
        const peaks = (read: ILifted["after"]) => {
          const result: number[] = [];
          let previous: number = 0;
          let rising: boolean = false;
          for (let i: number = 0; i <= 400; ++i) {
            const at: number = 2 + i / 400;
            const frame: IMoving = read(at);
            near(frame.at.position.z, before(at).at.position.z, 1e-6, "independent slide");
            const { y } = frame.velocity.linear;
            if (y > 0) {
              const correction: IAutoMovieStagedCurve = laid.value[0]!.coordinates[1]!;
              const sum: IAutoMovieStagedCurve = lifted.find(({ body }) => body === laid.value[0]!.body)!.coordinates[1]!;
              assert.fail(`the slide reversed at ${at} s with ${y} m/s on the left and ${read(at, "right").velocity.linear.y} on the right, ` +
                `base ${before(at).velocity.linear.y}, peaks at ${result.join(", ")} s, lift ${correction.coefficients.join(", ")}, ` +
                `unfolded lift rate ${evaluateStagedCurve(correction, at, 1)[0]}, folded ${sum.times.join(", ")} at ${sum.coefficients.join(", ")}`);
            }
            assert.ok(y <= 0, `the slide reversed at ${at} s`);
            if (rising && -y < previous) result.push(at - 1 / 400);
            if (-y !== previous) rising = -y > previous;
            previous = -y;
          }
          return result;
        };
        assert.equal(peaks(before).length, 1);
        const final = peaks(after);
        assert.equal(final.length, 1, `peaks at ${final.join(", ")} s`);
      }, descent);
    });

  test("an eased approach does not speed up again behind the clearance point", (): void => {
    // The clearance point at 0.75 lies before the last bend of the step at 0.82.
    lift({ clear: 0.075, way: 0.08, own: 0.35, firstClear: 0, approachFrom: "half" }, ({ solves, laid, after }) => {
      assert.ok(laid.success);
      assert.equal(solves, 1);
      near(after(2.75).at.position.y, 0.075, TOLERANCE, "clearance a quarter before landing");
      let previous: number = -after(2.75).velocity.linear.y;
      for (let look: number = 1; look <= 100; ++look) {
        const at: number = 2.75 + look / 400;
        const speed: number = -after(at).velocity.linear.y;
        assert.ok(speed <= previous + 1e-9, `from ${previous} to ${speed} m/s at ${at} s`);
        previous = speed;
      }
      near(previous, 0, 1e-6, "stationary end");
    }, prepareUnitStep(0.5));
  });

  test("what a range forbids is played as high as it goes, and the rest is told at both contacts", (): void => {
    lift({ clear: 0.3, way: 1, most: 0.1 }, ({ laid, after }) => {
      assert.ok(!laid.success);
      const missed = laid.errors.filter(({ kind }) => kind === "missed");
      assert.deepEqual(missed.map(({ segments }) => segments.slice(2)), [["end", "clear"], ["begin", "clear"]]);
      for (const { value } of missed) near(value as number, 0.2, TOLERANCE, "missing");
      near(after(2).at.position.y, 0.1, TOLERANCE, "height");
    });
  });

  test("begin clearance stays inside the contact's approach window", (): void => {
    lift({ clear: 0.1, way: 1, firstClear: 0, approachFrom: "half" }, ({ before, after }) => {
      near(after(1.5).at.position.y, before(1.5).at.position.y, 1e-6, "before approach starts");
      assert.ok(after(2.75).at.position.y >= 0.1 - TOLERANCE, `lifted inside approach: ${after(2.75).at.position.y}`);
      near(after(3).at.position.y, before(3).at.position.y, 1e-6, "at landing");
    });
  });

  const chain: IAutoMovieRig = createReachRig("fork", ["x", "x", "x", "x"], 1, 0);
  const fork: IAutoMovieStagingBody = placeBody("fork", {
    ...chain,
    joints: chain.joints!.map((joint, index) => index < 2 ? joint : { ...joint, parent: "h0Link" }),
  }, {}, true);
  const block = (id: string): IAutoMovieStagingBody => placeBody(id, createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 0.5, sites: [],
  }));
  const load: IAutoMovieStagingBody = block("load");
  const ahead = (from: IAutoMovieFrameReference): IAutoMovieFrameReference => offsetFrom(from, { x: 0, y: 0, z: 1 });
  const between = (
    id: string, from: string, to: string, a: IAutoMovieFrameReference, b: IAutoMovieFrameReference,
  ): IAutoMovieStagingRelation => ({ type: "relation", id, meet: "frames", during: spanOf(atMoment(from), atMoment(to)), a, b });

  /** Play a staging with the lifts of the step that has one body at a second, and read the height of `b` over `a` in the relation `lift`. */
  const liftIn = (
    bodies: readonly IAutoMovieStagingBody[],
    statements: readonly IAutoMovieStagingStatement[],
    { body: leading, at }: { readonly body: string; readonly at: number },
    work: (timed: ITimed, lifted: {
      readonly movement: IMovement;
      readonly index: number;
      readonly body: number;
      readonly laid: ReturnType<typeof liftOverEdges>;
      readonly gap: (second: number) => number;
    }) => void,
    fromBase: boolean = false,
  ): void => withTimed({
    ...TRIAL_SETTING, id: "relay", end: atMoment("end"), bodies,
    statements: [momentAt("begin", 0), momentAt("free", 0.25), momentAt("meet", 1), momentAt("end", 2), ...statements],
  }, (timed: ITimed): void => {
    const { staging } = timed;
    const body: number = staging.bodies.findIndex(({ id }) => id === leading);
    const { seconds } = timed.schedule;
    const step: number = timed.steps.findIndex(({ stretches }) =>
      stretches.some(({ body: one, from, to }) => one === body && seconds[from]! < at && at < seconds[to]!));
    const base = valueOf(layBase(timed));
    const start: IMovement = { ...base, led: [], corrections: [], masses: [] };
    const movement: IMovement = valueOf(firstWay(timed, start, step));
    const index: number = staging.statements.findIndex(({ statement }) => statement.type === "relation" && statement.id === "lift");
    const laid = liftOverEdges(timed, fromBase ? base : movement, step);
    const played = valueOf(playMovement(timed, { ...movement, corrections: laid.value }));
    const gap = (second: number): number => {
      const [a, b] = valueOf(frameMotion(timed, played.pieces, staging.statements[index]!.frames, second, "left"));
      return relativeMotion(a!, b!).place.values[1]!;
    };
    work(timed, { movement, index, body, laid, gap });
  });

  // A load that something else holds is not free to go, whichever of both frames it is.
  test.each([
    { held: true, exchanged: false }, { held: true, exchanged: true }, { held: false, exchanged: false },
  ])("a direct branch lifts against a load of its sibling in either declaration order, held=$held, frames exchanged=$exchanged", ({ held, exchanged }): void => {
    const branch: IAutoMovieFrameReference = ahead(onBody("fork", "h2Link"));
    const carry: IAutoMovieStagingRelation = between("carry", "begin", held ? "end" : "free", onBody("load"), ahead(onBody("fork", "h1Link")));
    const approach: IAutoMovieStagingRelation = {
      ...(exchanged ? between("lift", "meet", "end", branch, onBody("load")) : between("lift", "meet", "end", onBody("load"), branch)),
      begin: { over: 0, clear: 0.05 },
    };
    const level = goalOnValue({ id: "level", at: atMoment("begin", 0.5), body: "fork", of: "h0", axis: "turn", value: 0, spread: 0 });
    for (const bodies of [[fork, load], [load, fork]])
      for (const contacts of [[carry, approach], [approach, carry]])
        liftIn(bodies, [...contacts, level], { body: "fork", at: 0.75 }, (timed, { movement, index, body, laid, gap }) => {
          const axesAt = (second: number): readonly string[] => {
            const { moved } = openForLift(timed, movement.pieces, index, second);
            const opened = moved.find((one) => one.body === body)!;
            return Array.from(opened.coordinates, (axis) => timed.staging.bodies[body]!.rig.coordinates[axis]!.of);
          };
          assert.deepEqual(axesAt(0.125), ["h2"], "the shared hinge carries both branches");
          assert.deepEqual(axesAt(0.25), held ? ["h2"] : ["h0", "h2"], "the outgoing holder at release");
          assert.deepEqual(axesAt(0.5), ["h0", "h2"], "the independent goal keeps the shared hinge open");
          assert.deepEqual(axesAt(0.75), held ? ["h2"] : ["h0", "h2"]);
          valueOf(laid);
          near(gap(0.75), 0.05, TOLERANCE, "height above the load");
          near(gap(1), 0, 1e-6, "return to contact");
        }, !held);
  });

  test.each(["ground", "sibling"])("an arm that has laid a load on the %s goes away from it", (receiver): void => {
    const branch: IAutoMovieFrameReference = ahead(onBody("fork", "h2Link"));
    const under: IAutoMovieFrameReference = ahead(receiver === "ground" ? onBody("ground", "floor") : onBody("fork", "h1Link"));
    liftIn([placeGround(), fork, load], [
      { ...between("lift", "begin", "meet", branch, onBody("load")), end: { over: 0, clear: 0.05 } },
      between("carry", "meet", "end", under, onBody("load")),
    ], { body: "fork", at: 1.25 }, (_, { laid, gap }) => {
      valueOf(laid);
      near(gap(1), 0, 1e-6, "in contact");
      near(gap(1.25), 0.05, TOLERANCE, "a quarter of the time behind the contact");
    });
  });

  test("where both sides are held, the finding tells what holds the one that was asked", (): void => {
    const floor = (z: number): IAutoMovieFrameReference => offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z });
    liftIn([placeGround(), block("table"), load], [
      between("stands", "begin", "end", floor(0), onBody("table")),
      between("carry", "begin", "end", floor(1), onBody("load")),
      { ...between("lift", "meet", "end", ahead(onBody("table")), onBody("load")), begin: { over: 0, clear: 0.05 } },
    ], { body: "load", at: 0.75 }, (_, { laid }) => {
      assert.ok(!laid.success);
      const [missed, ...others] = laid.errors.filter(({ kind }) => kind === "missed");
      assert.equal(others.length, 0);
      near(missed!.value as number, 0.05, TOLERANCE, "missing");
      assert.match(missed!.reason, /"carry" has load/);
    });
  });
});
