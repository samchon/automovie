import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieDirections, IAutoMovieQuaternion, IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { followRound } from "../internal/least-work/followRound";
import { readKnot } from "../internal/least-work/readKnot";
import { viewPieces } from "../internal/motion-measuring/viewPieces";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawCart } from "../internal/test/drawCart";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMotionFolding } from "./AutoMovieKinematicsMotionFolding";
import { measureMotion } from "../internal/motion-measuring/measureMotion";
import { AutoMovieKinematicsSurfaceRolling } from "./AutoMovieKinematicsSurfaceRolling";

describe("A round surface that rolls", (): void => {
  const DEGREE: number = 180 / Math.PI;
  /** Of `playStated`, metres. */
  const DISTANCE: number = 0.001;
  /** Greatest error of what is added up over time, metres: at a knot of a curve, which is each end of a movement, it is the only one. */
  const SUMMED: number = DISTANCE / 4;
  /** Between two knots a curve may miss what was added up by as much again. */
  const WRITTEN: number = 2 * SUMMED;
  const { fromAxisAngleVector, multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const about = (axis: IAutoMovieVector3, radians: number): IAutoMovieQuaternion => fromAxisAngleVector(AutoMovieGeometryVector3.scale(axis, radians));
  const near = (value: number, wanted: number, error: number, name: string = ""): void => assert.ok(Math.abs(value - wanted) <= error, `${name}: ${value} in place of ${wanted}`);
  const apart = (one: IAutoMovieVector3, other: IAutoMovieVector3): number => AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(one, other));
  /** The greatest way of a corner of a unit cube between two attitudes. */
  const twisted = (one: IAutoMovieQuaternion, other: IAutoMovieQuaternion): number =>
    Math.max(...[{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((axis) => apart(rotateVector(one, axis), rotateVector(other, axis))));
  /** The attitude of the site of a wheel whose hub is at rest. */
  const LAID: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const OPEN = { type: "open" } as const;
  const FREE: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
  /** Where the round side of a relation is at some seconds of 2, and how far it has slipped there, as whatever checks a movement follows it. */
  const follow = (movement: Parameters<typeof followRound>[0], statement: number, at: readonly number[]) => {
    const read = followRound(movement, statement);
    assert.ok(read);
    return at.map((second) => {
      const there = read(second, second === 0 ? "right" : "left");
      assert.ok(there !== null && typeof there !== "string", `${second}: ${there}`);
      return there;
    });
  };

  interface IDrive {
    /** The rig that rolls. */
    readonly rig: IAutoMovieRig;

    /** Its root over 2 seconds. */
    readonly place: playStated.ICurve;
    readonly attitude?: playStated.ICurve;

    /** Factors of the powers of time in its coordinates. */
    readonly values?: Readonly<Record<string, number | readonly number[]>>;

    /** Its sites that touch the ground. */
    readonly treads?: readonly string[];

    /** Whether it is the first side. */
    readonly first?: boolean;
    readonly hold?: IAutoMovieDirections;
    readonly distance?: number;

    /** Changes its curves, which else have no jump. */
    readonly change?: (own: IAutoMovieResolvedPieces) => IAutoMovieResolvedPieces;
  }
  const drive = ({ rig, place, attitude = [0, 0, 0, 1], values = {}, treads = ["tread"], first = false, hold = FREE, distance, change = (own) => own }: IDrive) => {
    const played = playStated({
      end: 2,
      bodies: [{ id: "ground", rig: GROUND_RIG, fixed: true }, { id: "cart", rig, place, attitude, values }],
      statements: treads.map((frame) => {
        const [ground, tread] = [{ type: "body", body: "ground", frame: "top" }, { type: "body", body: "cart", frame }] as const;
        return {
          type: "relation", id: frame, meet: "surfaces",
          ...(distance === undefined ? {} : { tolerance: { distance } }),
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: first ? tread : ground, b: first ? ground : tread, hold,
        };
      }),
    });
    const { staging, schedule, motion, numberOf } = played;
    const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion).map((one) => (one.body === 1 ? change(one) : one));
    const { coordinates } = staging.bodies[1]!.rig;
    const read = (tread: string, stated: readonly string[] = []): AutoMovieKinematicsSurfaceRolling.IRolling => {
      const found = acceptStaged(AutoMovieKinematicsSurfaceRolling.read({
        staging, statement: numberOf(tread), stated: stated.map((of) => ({ body: 1, coordinate: coordinates.findIndex((one) => one.of === of) })),
      }));
      assert.ok(found);
      return found;
    };
    const lead = (more: Partial<AutoMovieKinematicsSurfaceRolling.ILead> = {}, stated: readonly string[] = []): readonly AutoMovieKinematicsSurfaceRolling.ILead[] =>
      treads.map((tread) => ({
        statement: numberOf(tread), interval: { start: 0, end: 2 }, coordinates: read(tread, stated).coordinates, shifts: false, turns: false, pivot: null, ...more,
      }));
    return {
      staging, schedule, motion, numberOf, pieces, read, lead,
      roll: (leads: readonly AutoMovieKinematicsSurfaceRolling.ILead[], taken: readonly AutoMovieKinematicsSurfaceRolling.ITaken[] = []) => {
        const answer = AutoMovieKinematicsSurfaceRolling.roll({ staging, pieces, body: 1, leads, taken });
        const { corrections } = answer.value;
        const at = (curveOf: (one: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve | null, width: number, second: number, side: "left" | "right" = "left"): readonly number[] => {
          const sum: number[] = Array.from({ length: width }, () => 0);
          for (const one of [pieces.find(({ body }) => body === 1)!, ...corrections]) {
            const { interval: { start, end } } = one;
            const curve = curveOf(one);
            if (curve !== null && (side === "left" && start < second || start <= second && side === "right") && (side === "left" ? second <= end : second < end))
              readKnot(curve, second, side).value.forEach((value, index) => { sum[index]! += value; });
          }
          return sum;
        };
        return {
          answer,
          /** Where each tread is in the movement with its rolling, and how far it has slipped there. */
          follow: (at: readonly number[], tread: string = treads[0]!) => {
            const rolling: readonly IAutoMovieResolvedPieces[] = corrections.reduce<readonly IAutoMovieResolvedPieces[]>((sum, one) =>
              acceptStaged(AutoMovieKinematicsMotionFolding.fold({ pieces: sum, corrections: [one], demand: null, tolerance: staging.staging.tolerance })), pieces);
            return follow({ staging, schedule, pieces: rolling }, numberOf(tread), at);
          },
          turnOf: (of: string, second: number, side: "left" | "right" = "left"): number => {
            const index: number = coordinates.findIndex((one) => one.of === of);
            const base: IAutoMovieResolvedPieces = pieces.find(({ body }) => body === 1)!;
            const still: number = base.coordinates[index] === null ? base.still[index]! : 0;
            return still + at(({ coordinates: curves }) => curves[index]!, 1, second, side)[0]!;
          },
          placeAt: (second: number): IAutoMovieVector3 => {
            const [x, y, z] = at(({ place: curve }) => curve, 3, second);
            return { x: x!, y: y!, z: z! };
          },
          attitudeAt: (second: number): IAutoMovieQuaternion => {
            const [x, y, z, w] = at(({ attitude: curve }) => curve, 4, second);
            return AutoMovieGeometryQuaternion.normalize({ x: x!, y: y!, z: z!, w: w! });
          },
        };
      },
      follow: (at: readonly number[]) => follow({ staging, schedule, pieces }, numberOf(treads[0]!), at),
    };
  };
  /** The same body without its joint, so that it rolls as a whole. */
  const alone = ({ links, joints: _joints, ...rig }: IAutoMovieRig): IAutoMovieRig => ({ ...rig, links: [links[1]!], joints: [] });
  const ball = (radius: number, kind: "sphere" | "box" = "sphere"): IAutoMovieRig => alone(drawWheel({ kind, radius, rolls: false }));

  test("a split tread accumulates lateral slip against its own distance", () => {
    for (const distance of [0.0004, 0.001]) {
      const driven = drive({
        rig: drawWheel({ kind: "cylinder", radius: 0.25 }), distance,
        place: [[0, 0.2], 0.25, [0, 0.0003]],
      });
      const [lead] = driven.lead();
      const { answer, turnOf } = driven.roll([1, 0].map((start) => ({
        ...lead!, interval: { start, end: start + 1 },
      })));
      assert.ok(answer.success);
      near(turnOf("hub", 2), -0.4 / 0.25 * DEGREE, distance / 0.25 * DEGREE);
      const warnings = answer.warnings ?? [];
      assert.equal(warnings.length, distance < 0.0006 ? 1 : 0);
      for (const warning of warnings) {
        assert.equal(warning.kind, "undecided");
        assert.deepEqual(warning.segments, ["statements", lead!.statement]);
        assert.ok(typeof warning.value === "number" && warning.value >= 0.0006);
      }
    }
  });

  test("a barrel rolling and turning in the same attitude curve reports the unresolved edge", () => {
    // The quaternion product of yaw and roll keeps the axle horizontal.
    const driven = drive({
      rig: drawWheel({ kind: "cylinder", radius: 0.25 }),
      place: [[0, 0.2], 0.25, 0], attitude: [[0, 0, 0.02], [0, 0.1], [0, 0.2], 1],
    });
    const { answer } = driven.roll(driven.lead());
    assert.ok(answer.success && answer.value.corrections.length > 0);
    assert.deepEqual(answer.warnings?.map(({ kind, value }) => [kind, value]), [["undecided", null]]);
  });

  test.each([0.05, 0.25, 1])("a slowing drive on a changing heading with radius %f", (radius) => {
    let reads = 0;
    let walks = 0;
    const driven = drive({
      rig: drawCart([{ id: "front", radius, trail: 0 }]), treads: ["tread-front"],
      place: [[0, 0.5], radius, [0, 0, 0.36, -0.12]],
      attitude: [0, [0, 0.1], 0, 1],
      change: (one) => ({ ...one, get place() { ++reads; return one.place; } }),
    });
    const [lead] = driven.lead();
    const rolled = driven.roll([{ ...lead!, get coordinates() { ++walks; return lead!.coordinates; } }]);
    assert.equal(walks, 1);
    // One walk should use fewer reads than checking the two-second
    // movement at every millisecond of the staging clock.
    assert.ok(reads > 0 && reads < 2 / driven.staging.staging.tolerance.time, String(reads));
    assert.ok(rolled.answer.success);
    assert.deepEqual(rolled.answer.warnings ?? [], []);
    // The root contributes a yaw of 2 atan(t/10) on top of the fork.
    for (const second of [0.25, 0.75, 1.25, 1.75]) {
      const heading = Math.atan2(0.36 * second * (2 - second), 0.5);
      near(rolled.turnOf("fork-front", second), -(heading + 2 * Math.atan(second / 10)) * DEGREE, 0.1);
    }
  });

  test("a slowing drive refines the first walk when its integrated travel falls short", () => {
    const radius = 1;
    const bend = 0.0032;
    const driven = drive({
      rig: drawCart([{ id: "front", radius, trail: 0, at: { x: 0, y: radius, z: 0 } }]), treads: ["tread-front"],
      place: [[0, 0.01, bend, -bend / 3], 0, 0],
    });
    const [lead] = driven.lead();
    let walks = 0;
    const rolled = driven.roll([{ ...lead!, get coordinates() { ++walks; return lead!.coordinates; } }]);
    assert.equal(walks, 2);
    assert.ok(rolled.answer.success);
    assert.deepEqual(rolled.answer.warnings ?? [], []);
    // Two one-second trapezoids miss bend/3 metres. The final curve must
    // follow the analytic integral even between the step times.
    assert.ok(bend / 3 > DISTANCE);
    for (let i = 1; i <= 128; ++i) {
      const t = i / 64;
      const travel = 0.01 * t + bend * t * t * (1 - t / 3);
      near(-radius * rolled.turnOf("hub-front", t) / DEGREE, travel, DISTANCE);
    }
  });

  test.each([1, -1])("a changing heading with a steering axis leaning %i degree reports the limiting quantity", (sign) => {
    const lean = sign / DEGREE;
    const radius = 0.25;
    const cart = drawCart([{ id: "front", radius, trail: 0 }]);
    const rig = {
      ...cart, joints: cart.joints!.map((joint) =>
        joint.id !== "fork-front" || joint.motion.type !== "axes" ? joint : {
          ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({
            ...axis, direction: { x: Math.sin(lean), y: Math.cos(lean), z: 0 },
          })) },
        }),
    };
    const driven = drive({ rig, place: [[0, 0.5], radius, [0, 0, 0.4]], treads: ["tread-front"] });
    const { answer } = driven.roll(driven.lead());
    // With the contact ahead of the inclined pin, the heading changes
    // discontinuously as its projected trail vanishes. An unresolved
    // step must refuse the correction and name the joint change.
    if (sign > 0) {
      assert.ok(!answer.success);
      assert.deepEqual(answer.value.corrections, []);
      assert.equal(answer.errors.length, 1);
      const error = answer.errors[0]!;
      assert.equal(error.kind, "undecided");
      assert.ok(typeof error.value === "number" && error.value > 0);
      assert.match(error.reason, /rate change times the step.*deg/);
      return;
    }
    assert.ok(answer.success && answer.value.corrections.length > 0);
    assert.equal(answer.warnings?.length, 1);
    assert.equal(answer.warnings?.[0]?.kind, "undecided");
  });

  test("one held direction on the turning side keeps its correction and reports one gap", () => {
    const driven = drive({
      rig: drawWheel({ kind: "cylinder", radius: 0.25 }), first: true,
      place: [[0, 0.2], 0.25, 0], hold: { ...FREE, x: OPEN },
    });
    const { answer } = driven.roll(driven.lead());
    assert.ok(answer.success && answer.value.corrections.length > 0);
    assert.deepEqual(answer.warnings?.map(({ kind, value }) => [kind, value]), [["undecided", null]]);
  });

  test("a wheel that is led turns by its way over its radius, with whole turns", (): void => {
    for (const [radius, way] of [[0.3, 0.6 * Math.PI], [0.25, 2], [0.01, 2], [3, 2]] as const)
      for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) {
        const driven = drive({ rig: drawWheel({ kind, radius }), place: [[0, way / 2], radius, 0], first });
        const { body, flat, coordinates, driven: isDriven, steers, tumbles } = driven.read("tread");
        assert.deepEqual([body, flat, Array.from(coordinates), isDriven, steers, tumbles], [1, 0, [0], false, false, false]);
        const rolled = driven.roll(driven.lead());
        assert.ok(rolled.answer.success);
        // It goes along +X, so the turn about +Z is negative.
        const seconds: readonly number[] = [0.5, 1, 2];
        rolled.follow(seconds).forEach(({ at, slip }, index) => {
          const gone: number = (way * seconds[index]!) / 2;
          near(rolled.turnOf("hub", seconds[index]!), (-gone / radius) * DEGREE, (DISTANCE / radius) * DEGREE, `${kind} ${radius}`);
          assert.ok(apart(at.position, { x: gone, y: radius, z: 0 }) < DISTANCE);
          assert.ok(twisted(at.rotation, multiply(about({ x: 0, y: 0, z: 1 }, -gone / radius), LAID)) < DISTANCE / radius);
          assert.ok(Math.hypot(...slip) < DISTANCE, `${kind} ${radius}`);
        });
      }
  });

  test("a turn follows a way that speeds up, stops and goes back", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.25 }), place: [[0, 1.5, -0.75, -0.1], 0.25, 0] });
    const rolled = driven.roll(driven.lead());
    for (const second of Array.from({ length: 20 }, (_, index) => (index + 1) / 10))
      near(rolled.turnOf("hub", second), (-(1.5 * second - 0.75 * second ** 2 - 0.1 * second ** 3) / 0.25) * DEGREE, (DISTANCE / 0.25) * DEGREE);
  });

  test("a wheel on a curved way turns by the way along its heading and slips across it", (): void => {
    const radius: number = 0.2;
    const [across, along]: readonly (readonly number[])[] = [[0, 0.9, 0.2, -0.05], [0, -0.1, -0.3, 0.08]];
    const speed = ([, first, second, third]: readonly number[], at: number): number => first! + 2 * second! * at + 3 * third! * at * at;
    // The attitude (0, t / 4, 0, 1) heads by 2 atan(t / 4) about +Y.
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius }), place: [across!, radius, along!], attitude: [0, [0, 0.25], 0, 1] });
    const sums: number[] = [0, 0, 0];
    const steps: number = 2000;
    for (let index: number = 0; index <= steps; ++index) {
      const at: number = (2 * index) / steps;
      const weight: number = ((index === 0 || index === steps ? 1 : index % 2 === 1 ? 4 : 2) * 2) / steps / 3;
      const heading: number = 2 * Math.atan(at / 4);
      const [x, z] = [speed(across!, at), speed(along!, at)];
      const sideways: number = x * Math.sin(heading) + z * Math.cos(heading);
      sums[0]! += weight * (x * Math.cos(heading) - z * Math.sin(heading));
      sums[1]! += weight * sideways * Math.sin(heading);
      sums[2]! += weight * sideways * Math.cos(heading);
    }
    const rolled = driven.roll(driven.lead());
    near(rolled.turnOf("hub", 2), (-sums[0]! / radius) * DEGREE, (SUMMED / radius) * DEGREE);
    // The slip is read back from the curve that was written. On the way the curve misses the turn by
    // `WRITTEN` at most, which the heading, that turns by less than one radian, brings into the slip, and
    // reading it adds a sum of its own.
    const [{ slip }] = rolled.follow([2]) as [ReturnType<typeof rolled.follow>[number]];
    for (const axis of [0, 1] as const) near(slip[axis], sums[axis + 1]!, SUMMED + WRITTEN + SUMMED);
    assert.ok(Math.hypot(...slip) > 0.1);
  });

  test("a ball turns about the axis along the ground square to its way, and keeps the turns of each part", (): void => {
    const radius: number = 0.2;
    const straight = drive({ rig: ball(radius), place: [[0, 1.5], radius, [0, 2]] });
    const { coordinates, driven, tumbles } = straight.read("tread");
    assert.deepEqual([coordinates.length, driven, tumbles], [0, false, true]);
    const rolled = straight.roll(straight.lead({ turns: true }));
    // It turns over almost four times, so both signs of its quaternion are passed.
    for (const second of [0.4, 1, 2]) {
      // Four numbers that turn evenly are no cubic, so between its knots the curve has an error of its own.
      assert.ok(twisted(rolled.attitudeAt(second), about({ x: 0.8, y: 0, z: -0.6 }, (2.5 * second) / radius)) < (second === 2 ? SUMMED : WRITTEN) / radius, `${second}`);
      assert.ok(apart(rolled.placeAt(second), { x: 1.5 * second, y: radius, z: 2 * second }) < DISTANCE);
    }
    // The slip is read back from that curve, and reading it adds a sum of its own.
    for (const { slip } of rolled.follow([1, 2])) assert.ok(Math.hypot(...slip) < WRITTEN + SUMMED);
    // A site beside the middle turns the ball no other way.
    const moved = drive({ rig: alone(drawWheel({ kind: "sphere", radius, rolls: false, offset: { x: 0.05, y: -0.1, z: 0.08 } })), place: [[0, 1.5], radius, [0, 2]] });
    const beside = moved.roll(moved.lead({ turns: true }));
    for (const second of [0.6, 2]) assert.ok(twisted(beside.attitudeAt(second), rolled.attitudeAt(second)) < DISTANCE / radius);

    // A quarter turn along +X and then one along +Z are not those of the straight way between both ends.
    const quarter: number = (radius * Math.PI) / 2;
    const corner: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(0, quarter, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0, quarter, 0, 0, 0, radius, 0, 0, 0, 0, quarter, 0, 0),
    };
    const bent = drive({ rig: ball(radius), place: corner });
    assert.ok(twisted(bent.roll(bent.lead({ turns: true })).attitudeAt(2), multiply(about({ x: 1, y: 0, z: 0 }, Math.PI / 2), about({ x: 0, y: 0, z: 1 }, -Math.PI / 2))) < SUMMED / radius);
  });

  test("a body whose turns are held does not roll", (): void => {
    const held = drive({ rig: ball(0.2), place: [[0, 1], 0.2, 0], hold: {} });
    const { heads, tumbles } = held.read("tread");
    assert.deepEqual([heads, tumbles], [false, false]);
    assert.ok(twisted(held.roll(held.lead({ turns: true })).attitudeAt(2), { x: 0, y: 0, z: 0, w: 1 }) < DISTANCE / 0.2);
  });

  test("a cube goes on by its edge with every quarter turn", (): void => {
    const half: number = 0.25;
    // It tips over its lowest edge while its middle is led along a level line.
    const driven = drive({ rig: ball(half, "box"), place: [[0, 4 * half], half, 0] });
    const rolled = driven.roll(driven.lead({ turns: true }));
    [0.25, 0.5, 1, 2].forEach((second, index) => {
      const turn: number = [45, 90, 180, 360][index]! / DEGREE;
      // An edge comes down between two seconds at which anything is known to change, which costs the sum more.
      assert.ok(twisted(rolled.attitudeAt(second), about({ x: 0, y: 0, z: 1 }, -turn)) < (DISTANCE + (second === 2 ? 0 : SUMMED)) / half, `${second}`);
    });
    // Read back from the curve: its error at the farthest corner, and that of the reading.
    for (const { slip } of rolled.follow([1, 2])) assert.ok(Math.hypot(...slip) < (DISTANCE + SUMMED) * Math.SQRT2 + SUMMED);
    assert.deepEqual(rolled.answer.warnings ?? [], []);
  });

  test("a wheel whose turn is stated leads its body", (): void => {
    const radius: number = 0.3;
    // It heads by 30 degrees about +Y, so its body goes along (cos 30, 0, -sin 30).
    const driven = drive({
      rig: drawWheel({ kind: "cylinder", radius }), place: [1, radius, 2], attitude: [0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)], values: { hub: [0, -90, -20] },
    });
    const { driven: isDriven, coordinates } = driven.read("tread", ["hub"]);
    assert.deepEqual([isDriven, coordinates.length], [true, 0]);
    const rolled = driven.roll(driven.lead({ shifts: true, turns: true }, ["hub"]));
    for (const second of [0.5, 2]) {
      const way: number = ((90 * second + 20 * second ** 2) / DEGREE) * radius;
      assert.ok(apart(rolled.placeAt(second), { x: 1 + way * Math.cos(Math.PI / 6), y: radius, z: 2 - way * Math.sin(Math.PI / 6) }) < DISTANCE);
      assert.ok(twisted(rolled.attitudeAt(second), about({ x: 0, y: 1, z: 0 }, Math.PI / 6)) < DISTANCE / radius);
    }
  });

  test("two driven wheels of one axle steer their body by their difference", (): void => {
    const [radius, half] = [0.2, 0.4];
    const cart = drawCart([{ id: "left", radius, at: { x: 0, y: 0, z: -half } }, { id: "right", radius, at: { x: 0, y: 0, z: half } }]);
    const driven = drive({
      rig: cart, place: [0, radius, 0], treads: ["tread-left", "tread-right"], values: { "hub-left": [0, -60], "hub-right": [0, -120] },
    });
    const rolled = driven.roll(driven.lead({ shifts: true, turns: true }, ["hub-left", "hub-right"]));
    // The body goes on a circle with its middle beside the slower wheel, at three half axles from the middle.
    const [slow, fast] = [(60 / DEGREE) * radius, (120 / DEGREE) * radius];
    const [turning, around] = [(fast - slow) / (2 * half), (half * (fast + slow)) / (fast - slow)];
    for (const second of [0.7, 2]) {
      const angle: number = turning * second;
      assert.ok(apart(rolled.placeAt(second), { x: around * Math.sin(angle), y: radius, z: -around * (1 - Math.cos(angle)) }) < DISTANCE, `${second}`);
      assert.ok(twisted(rolled.attitudeAt(second), about({ x: 0, y: 1, z: 0 }, angle)) < DISTANCE / half);
    }
  });

  test("a trailer turns into the way of its hitch", (): void => {
    // Behind a hitch that goes straight on, tan(φ / 2) falls as the way over the length (tractrix).
    const [radius, length, speed, begin] = [0.2, 1.5, 1.2, 1.1];
    const driven = drive({
      rig: drawCart([{ id: "back", radius }]), treads: ["tread-back"],
      place: [[-length * Math.cos(begin), speed], radius, length * Math.sin(begin)], attitude: [0, Math.sin(begin / 2), 0, Math.cos(begin / 2)],
    });
    const rolled = driven.roll(driven.lead({ turns: true, pivot: { x: length, y: 0, z: 0 } }));
    for (const second of [0.5, 1.3, 2]) {
      const heading: number = 2 * Math.atan(Math.tan(begin / 2) * Math.exp((-speed * second) / length));
      assert.ok(twisted(rolled.attitudeAt(second), about({ x: 0, y: 1, z: 0 }, heading)) < DISTANCE / length, `${second}`);
      const hitch = AutoMovieGeometryVector3.add(rolled.placeAt(second), rotateVector(rolled.attitudeAt(second), { x: length, y: 0, z: 0 }));
      assert.ok(apart(hitch, { x: speed * second, y: radius, z: 0 }) < DISTANCE);
    }
  });

  test("a wheel that trails behind its hinge swings in", (): void => {
    const [radius, trail, speed, begin] = [0.05, 0.12, 0.3, 100];
    const driven = drive({
      rig: drawCart([{ id: "one", radius, trail }]), treads: ["tread-one"], place: [[0, speed], radius, 0], values: { "fork-one": begin },
    });
    const { coordinates, steers } = driven.read("tread-one");
    assert.deepEqual([coordinates.length, steers], [2, false]);
    const rolled = driven.roll(driven.lead());
    for (const second of [0.4, 1, 2]) {
      const angle: number = 2 * Math.atan(Math.tan(begin / DEGREE / 2) * Math.exp((-speed * second) / trail)) * DEGREE;
      near(rolled.turnOf("fork-one", second), angle, (DISTANCE / trail) * DEGREE, `${second}`);
    }
  });

  test("a wheel under its hinge heads where the hinge goes", (): void => {
    const radius: number = 0.3;
    const driven = drive({
      rig: drawCart([{ id: "front", radius, trail: 0 }]), treads: ["tread-front"], place: [[0, 0.5], radius, [0, 0, 0.4]],
    });
    assert.equal(driven.read("tread-front").steers, true);
    const rolled = driven.roll(driven.lead());
    assert.deepEqual(rolled.answer.warnings ?? [], []);
    for (const second of [0.5, 1, 1.9]) near(rolled.turnOf("fork-front", second), -Math.atan2(0.8 * second, 0.5) * DEGREE, 0.1);
    // The length of the parabola, in closed form.
    const slope: number = (0.8 * 2) / 0.5;
    const length: number = ((0.5 * 0.5) / 0.8 / 2) * (slope * Math.sqrt(1 + slope ** 2) + Math.asinh(slope));
    near(rolled.turnOf("hub-front", 2), (-length / radius) * DEGREE, (2 * DISTANCE / radius) * DEGREE);
  });

  test("two wheels on one shaft take the turn with the least slip together", (): void => {
    const [small, large] = [0.2, 0.3];
    const cart = drawCart([{ id: "small", radius: small, at: { x: 0, y: small, z: -1 } }, { id: "large", radius: large, at: { x: 0, y: large, z: 1 } }], [{
      type: "sum", id: "shaft", range: { least: 0, most: 0 },
      terms: [{ coordinate: { of: "hub-small" }, factor: 1 }, { coordinate: { of: "hub-large" }, factor: -1 }],
    }]);
    const driven = drive({ rig: cart, place: [[0, 0.7], 0, 0], treads: ["tread-small", "tread-large"] });
    let walks = 0;
    const rolled = driven.roll(driven.lead().map((lead, index) => index ? lead : {
      ...lead, get coordinates() { ++walks; return lead.coordinates; },
    }));
    const turn: number = -((0.7 * (small + large)) / (small ** 2 + large ** 2)) * 2 * DEGREE;
    for (const of of ["hub-small", "hub-large"]) near(rolled.turnOf(of, 2), turn, (DISTANCE / small) * DEGREE);
    assert.equal(walks, 1);
    const warnings = rolled.answer.warnings ?? [];
    assert.equal(warnings.length, 2);
    for (const [index, radius] of [small, large].entries()) {
      const warning = warnings[index]!;
      assert.equal(warning.kind, "undecided");
      assert.ok(typeof warning.value === "number" && warning.value >= Math.abs(1.4 + radius * turn / DEGREE));
    }
  });

  test("a wheel turns on when it lifts off, goes on from there at the next touch, and gives way to a statement", (): void => {
    const radius: number = 0.25;
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius }), place: [[0, 1, 1], radius, 0] });
    const [one] = driven.lead();
    const parts = [{ ...one!, interval: { start: 0, end: 1 } }, { ...one!, interval: { start: 1.5, end: 2 } }];
    const error: number = (DISTANCE / radius) * DEGREE;
    const rolled = driven.roll(parts);
    assert.ok(rolled.answer.success);
    // Two metres to the first second, then 3 m/s of the tread, then the way of the body again.
    for (const [second, way] of [[1, 2], [1.5, 3.5], [2, 3.5 + 6 - 3.75]] as const) near(rolled.turnOf("hub", second), (-way / radius) * DEGREE, error, `${second}`);

    const stopped = driven.roll([parts[0]!], [{ coordinate: 0, second: 1.5 }]);
    assert.deepEqual(refuseStaged(stopped.answer).map(({ kind }) => kind), ["conflict"]);
    near(stopped.turnOf("hub", 1.5, "left"), (-3.5 / radius) * DEGREE, error);
    // Of 802 degrees the two whole turns stay.
    near(stopped.turnOf("hub", 1.5, "right"), -720, error);
    near(stopped.turnOf("hub", 2), -720, error);
  });

  test("a statement that begins at the turn that is there takes the wheel over without a jump", (): void => {
    const radius: number = 0.25;
    const rig: IAutoMovieRig = drawWheel({ kind: "cylinder", radius });
    const place: playStated.ICurve = [[0, 1, 1], radius, 0];
    const taken = [{ coordinate: 0, second: 1.5 }];
    const error: number = (DISTANCE / radius) * DEGREE;
    const untaken = drive({ rig, place });
    const there: number = untaken.roll(untaken.lead({ interval: { start: 0, end: 1 } })).turnOf("hub", 1.5);
    // The curve below stands at 0 until the statement begins, so it jumps by all that was rolled.
    for (const [more, kept, kinds] of [[0, 0, []], [720, -720, []], [130, 0, ["conflict"]], [-1000, 1080, ["conflict"]]] as const) {
      const driven = drive({
        rig, place,
        change: (own) => ({ ...own, coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(0, 1.5, 2), coefficients: Float64Array.of(0, 0, 0, 0, there + more, 0, 0, 0) }] }),
      });
      const rolled = driven.roll(driven.lead({ interval: { start: 0, end: 1 } }), taken);
      const findings = rolled.answer.success ? [] : refuseStaged(rolled.answer);
      assert.deepEqual(findings.map(({ kind }) => kind), kinds, `${more}`);
      // What it stands ahead of the statement, less the whole turns that stay.
      findings.forEach(({ value }) => near(value as number, -more - kept, error));
      near(rolled.turnOf("hub", 1.5, "left"), there, error);
      for (const side of ["left", "right"] as const) near(rolled.turnOf("hub", side === "left" ? 2 : 1.5, side), there + more + kept, error);
    }
  });

  test("a statement that goes on from the turn that is there keeps all of it, until one with a value takes it back", (): void => {
    const radius: number = 0.25;
    const error: number = (DISTANCE / radius) * DEGREE;
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius }), place: [[0, 1, 1], radius, 0] });
    const [one] = driven.lead();
    const early = { ...one!, interval: { start: 0, end: 1 } };
    // Two metres to the first second, then 3 m/s of the tread for a quarter of a second.
    const there: number = (-2.75 / radius) * DEGREE;
    const carried = driven.roll([early], [{ coordinate: 0, second: 1.25, goesOn: true }]);
    assert.ok(carried.answer.success);
    for (const [second, side] of [[1.25, "left"], [1.25, "right"], [1.6, "left"], [2, "left"]] as const) near(carried.turnOf("hub", second, side), there, error, `${second} ${side}`);

    const touched = driven.roll([early, { ...one!, interval: { start: 1.5, end: 2 } }], [{ coordinate: 0, second: 1.25, goesOn: true }]);
    near(touched.turnOf("hub", 2), there - ((6 - 3.75) / radius) * DEGREE, error);

    // Of 630 degrees the two whole turns stay.
    const back = driven.roll([early], [{ coordinate: 0, second: 1.25, goesOn: true }, { coordinate: 0, second: 1.75 }]);
    assert.deepEqual(refuseStaged(back.answer).map(({ kind }) => kind), ["conflict"]);
    near(back.turnOf("hub", 1.75, "left"), there, error);
    near(back.turnOf("hub", 1.75, "right"), 360 * Math.round(there / 360), error);
  });

  test("a statement that begins at the place that is there takes the body over without a jump", (): void => {
    const radius: number = 0.3;
    const values = { hub: [0, -90] };
    const rig: IAutoMovieRig = drawWheel({ kind: "cylinder", radius });
    const way: number = (90 / DEGREE) * radius;
    for (const [more, kinds] of [[0, []], [1, ["conflict"]]] as const) {
      const driven = drive({
        rig, values, place: [0, radius, 0],
        change: (own) => ({
          ...own,
          place: { kind: "place", width: 3, times: Float64Array.of(0, 1, 2), coefficients: Float64Array.of(0, 0, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0, way + more, 0, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0) },
        }),
      });
      const rolled = driven.roll(driven.lead({ shifts: true, turns: true, interval: { start: 0, end: 1 } }, ["hub"]), [{ coordinate: -1, second: 1 }]);
      const findings = rolled.answer.success ? [] : refuseStaged(rolled.answer);
      assert.deepEqual(findings.map(({ kind }) => kind), kinds);
      findings.forEach(({ value }) => near(value as number, more, SUMMED));
      assert.ok(apart(rolled.placeAt(1), { x: way, y: radius, z: 0 }) < SUMMED);
      assert.ok(apart(rolled.placeAt(2), { x: way + more, y: radius, z: 0 }) < DISTANCE);
    }
  });

  test("a movement that is not known adds nothing and is told", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.2 }), place: [[0, 1], 0.2, 0] });
    const broken = driven.pieces.map((one) => (one.body === 1 ? { ...one, place: null } : one));
    const answer = AutoMovieKinematicsSurfaceRolling.roll({ staging: driven.staging, pieces: broken, body: 1, leads: driven.lead(), taken: [] });
    assert.deepEqual([refuseStaged(answer).map(({ kind }) => kind), answer.value.corrections], [["missing"], []]);
  });

  test("the slip of a turn that is given is that which the judge of the motion reads", (): void => {
    for (const kind of ["cylinder", "sphere"] as const) for (const first of [false, true]) {
      const driven = drive({ rig: drawWheel({ kind, radius: 0.3 }), place: [[0, 1.2], 0.3, [0, 0, 0.1]], values: { hub: [0, (-0.6 / 0.3) * DEGREE] }, first });
      const { staging, schedule, motion, numberOf } = driven;
      // The one that may turn makes up for what its hub lacks, evenly, and keeps what lies across.
      const mended = driven.roll(driven.lead());
      for (const second of [0.7, 2]) {
        near(mended.turnOf("hub", second), ((-1.2 * second) / 0.3) * DEGREE, (DISTANCE / 0.3) * DEGREE);
        near(Math.hypot(...mended.follow([second])[0]!.slip), 0.1 * second ** 2, DISTANCE);
        const [given] = driven.follow([second]);
        assert.ok(given);
        assert.equal(given.statement, numberOf("tread"));
        near(Math.hypot(...given.slip), Math.hypot(0.6 * second, 0.1 * second ** 2), 0.00035);
        (["x", "z"] as const).forEach((measure, axis) => {
          const [span] = acceptStaged(measureMotion({
            staging, schedule, motion, statement: numberOf("tread"), measure, interval: { start: second, end: second }, side: "left", question: null, resolution: 1e-4,
          })).spans;
          assert.ok(span?.type === "known");
          near(given.slip[axis]!, span.last, 0.00035, `${kind} ${first} ${measure}`);
        });
      }
    }
  });

  test("a site beside the middle of its ball stands where the relation names it", (): void => {
    const offset: IAutoMovieVector3 = { x: 0.05, y: -0.1, z: 0.08 };
    const driven = drive({ rig: drawWheel({ kind: "sphere", radius: 0.2, rolls: false, offset }), place: [[0, 0.5], 0.2, 0], values: { hub: [0, (-0.5 / 0.2) * DEGREE] } });
    const [there] = driven.follow([2]);
    assert.ok(there);
    assert.ok(Math.hypot(...there.slip) < DISTANCE);
    const turned: IAutoMovieQuaternion = about({ x: 0, y: 0, z: 1 }, -1 / 0.2);
    assert.ok(apart(there.at.position, AutoMovieGeometryVector3.add({ x: 1, y: 0.2, z: 0 }, rotateVector(turned, offset))) < DISTANCE);
    assert.ok(twisted(there.at.rotation, multiply(turned, LAID)) < DISTANCE / 0.2);
  });

  test("a second is answered alike whichever others are asked, and nothing touches outside of the relation", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.2 }), place: [[0, 0.9, 0.2], 0.2, [0, 0, -0.3]], attitude: [0, [0, 0.25], 0, 1] });
    assert.deepEqual(driven.follow([2, 0.1, 1.3]).slice(2), driven.follow([1.3]));
    assert.deepEqual(driven.follow([0])[0]!.slip, [0, 0]);
    const read = followRound(driven, driven.numberOf("tread"));
    assert.deepEqual([-1, 3].map((second) => read!(second, "left")), [null, null]);
  });

  test("a movement that is not known tells what is missing and gives no place", (): void => {
    const driven = drive({ rig: drawWheel({ kind: "cylinder", radius: 0.2 }), place: [[0, 1], 0.2, 0] });
    const read = followRound({ ...driven, pieces: [] }, driven.numberOf("tread"));
    assert.equal(typeof read!(0, "right"), "string");
    assert.equal(read!(1, "left"), null);
  });

  /** Two bodies whose sites meet from the begin on, the second one 1.2 metres above the first. */
  const pairUp = (frame: string, low: Omit<playStated.IBody, "id">, high: Omit<playStated.IBody, "id">) => {
    const { staging, schedule, motion, numberOf } = playStated({
      end: 2, bodies: [{ id: "low", ...low }, { id: "high", place: [0, 1.2, 0], ...high }],
      statements: [{
        type: "relation", id: "rolls", meet: "surfaces", hold: FREE,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, a: { type: "body", body: "low", frame }, b: { type: "body", body: "high", frame },
      }],
    });
    return { staging, schedule, pieces: viewPieces(staging, motion), statement: numberOf("rolls") };
  };

  test("two flat surfaces have no way to follow", (): void => {
    const flat = pairUp("top", { rig: GROUND_RIG, fixed: true }, { rig: { ...GROUND_RIG, id: "cart" } });
    assert.equal(followRound(flat, flat.statement), null);
    assert.equal(acceptStaged(AutoMovieKinematicsSurfaceRolling.read({ ...flat, stated: [] })), null);
  });

  test("a wheel that spins on a ball that stands slips by the way of its rim", (): void => {
    const spun = pairUp("tread", { rig: drawWheel({ kind: "sphere", radius: 1 }), fixed: true }, { rig: drawWheel({ kind: "sphere", radius: 0.2 }), values: { hub: [0, 90] } });
    const [there] = follow(spun, spun.statement, [1]);
    assert.ok(there);
    // Its lowest point runs along +X, which is -Z of the site under it.
    near(there.slip[0], 0, SUMMED);
    near(there.slip[1], -0.2 * (Math.PI / 2), SUMMED);
  });

  test("a ball over a capsule retains the correction with one unknown bound", () => {
    const low = drawWheel({ kind: "sphere", radius: 1 });
    const driven = pairUp("tread", {
      rig: {
        ...low,
        sites: [{
          ...low.sites![0]!,
          surface: { type: "line", closed: false, radius: 1, points: [{ x: -0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }] },
        }],
      },
      values: { hub: [0, 30] },
    }, { rig: drawWheel({ kind: "sphere", radius: 0.2 }) });
    const asked = acceptStaged(AutoMovieKinematicsSurfaceRolling.read({ ...driven, stated: [] }));
    assert.ok(asked);
    const answer = AutoMovieKinematicsSurfaceRolling.roll({
      ...driven, body: 1, taken: [],
      leads: [{ statement: driven.statement, interval: { start: 0, end: 2 }, coordinates: asked.coordinates, shifts: false, turns: false, pivot: null }],
    });
    assert.ok(answer.success && answer.value.corrections.length > 0);
    assert.deepEqual(answer.warnings?.map(({ kind, value }) => [kind, value]), [["undecided", null]]);
  });

  test("a wheel turns with the one that drives it, by the share of both radii", (): void => {
    const driven = pairUp("tread", { rig: drawWheel({ kind: "sphere", radius: 1 }), values: { hub: [0, 30, 5] } }, { rig: drawWheel({ kind: "sphere", radius: 0.2 }) });
    const asked = acceptStaged(AutoMovieKinematicsSurfaceRolling.read({ ...driven, stated: [] }));
    assert.ok(asked);
    assert.deepEqual([asked.body, asked.flat, Array.from(asked.coordinates)], [1, 0, [0]]);
    const answer = AutoMovieKinematicsSurfaceRolling.roll({
      ...driven, body: 1, taken: [],
      leads: [{ statement: driven.statement, interval: { start: 0, end: 2 }, coordinates: asked.coordinates, shifts: false, turns: false, pivot: null }],
    });
    const { corrections } = acceptStaged(answer);
    assert.deepEqual(answer.warnings ?? [], []);
    const turned: number = corrections.reduce((sum, { coordinates, interval }) =>
      (coordinates[0] && interval.start < 2 && interval.end >= 2 ? sum + readKnot(coordinates[0], 2, "left").value[0]! : sum), 0);
    near(turned, -80 / 0.2, (SUMMED / 0.2) * DEGREE);
  });

  test("read, roll, slip and place stay scale-invariant across small and large wheel radii and orientations", (): void => {
    for (const radius of [0.02, 2.5]) {
      const distance = 2 * Math.PI * radius;
      const driven = drive({ rig: drawWheel({ kind: "cylinder", radius }), place: [[0, distance / 2], radius, 0] });
      const statement = driven.staging.statements.findIndex((s) => s.statement.type === "relation");
      assert.ok(statement >= 0);
      const asked = acceptStaged(AutoMovieKinematicsSurfaceRolling.read({
        staging: driven.staging,
        statement,
        stated: [],
      }));
      assert.ok(asked !== null && asked.body === 1);
      // Direct AutoMovieKinematicsSurfaceRolling.place returns the round side frame relative to ground.
      const placed = AutoMovieKinematicsSurfaceRolling.place({
        staging: driven.staging,
        pieces: driven.pieces,
        statement,
        second: 1,
        side: "right",
      });
      assert.ok(placed !== null);
      near(placed.position.x, distance / 2, 1e-6 * radius);
      near(placed.position.y, radius, 1e-6 * radius);
      // Missing pieces returns null cleanly.
      assert.equal(AutoMovieKinematicsSurfaceRolling.place({
        staging: driven.staging,
        pieces: [],
        statement,
        second: 1,
        side: "right",
      }), null);
      // Rolling turns the wheel by one full turn (-360 deg) over 2 s regardless of radius scale.
      const { corrections } = acceptStaged(AutoMovieKinematicsSurfaceRolling.roll({
        staging: driven.staging,
        pieces: driven.pieces,
        body: 1,
        taken: [],
        leads: [{ statement, interval: { start: 0, end: 2 }, coordinates: asked.coordinates, shifts: false, turns: false, pivot: null }],
      }));
      const folded = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
        pieces: driven.pieces,
        corrections,
        demand: null,
        tolerance: driven.staging.staging.tolerance,
      }));
      const [followed] = follow({ ...driven, pieces: folded }, statement, [2]);
      assert.ok(followed);
      near(followed.slip[0], 0, 2e-3 * Math.max(1, radius));
      near(followed.slip[1], 0, 2e-3 * Math.max(1, radius));
    }
  });

  test("rolling along a C1-smooth piecewise cubic keeps a continuous attitude rate across interior knots", (): void => {
    const radius: number = 0.25;
    // C1-smooth 3-piece cubic along X over [0, 2]: quadratic ease-in [0, 0.4], constant speed [0.4, 1.6], quadratic ease-out [1.6, 2.0].
    // Position and velocity match at t = 0.4 and t = 1.6, while acceleration jumps there.
    const smooth: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.4, 1.6, 2),
      coefficients: Float64Array.of(
        // [0, 0.4]: x(u) = 1.25 u^2 (x(0.4) = 0.2, x'(0.4) = 1.0)
        0, 0, 1.25, 0, radius, 0, 0, 0, 0, 0, 0, 0,
        // [0.4, 1.6]: x(u) = 0.2 + 1.0 u (x(1.2) = 1.4, x'(1.2) = 1.0)
        0.2, 1, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0,
        // [1.6, 2.0]: x(u) = 1.4 + 1.0 u - 1.25 u^2 (x(0.4) = 1.6, x'(0.4) = 0)
        1.4, 1, -1.25, 0, radius, 0, 0, 0, 0, 0, 0, 0,
      ),
    };
    const driven = drive({
      rig: alone(drawWheel({ kind: "sphere", radius, rolls: false })),
      place: smooth,
    });
    const { corrections } = acceptStaged(
      AutoMovieKinematicsSurfaceRolling.roll({
        staging: driven.staging,
        pieces: driven.pieces,
        body: 1,
        taken: [],
        leads: driven.lead({ turns: true }),
      }),
    );
    const folded = acceptStaged(
      AutoMovieKinematicsMotionFolding.fold({
        pieces: driven.pieces,
        corrections,
        demand: null,
        tolerance: driven.staging.staging.tolerance,
      }),
    );
    const attitude = folded.find((one) => one.body === 1)?.attitude ?? null;
    assert.ok(attitude !== null);
    for (const knot of [0.4, 1.6]) {
      const left = readKnot(attitude, knot, "left");
      const right = readKnot(attitude, knot, "right");
      for (let i: number = 0; i < 4; ++i) {
        near(left.value[i]!, right.value[i]!, 1e-6, `value[${i}] at ${knot}`);
        near(left.rate[i]!, right.rate[i]!, 1e-4, `rate[${i}] at ${knot}`);
      }
    }

    // read returns null immediately with zero stated reads when the statement is not a rolling relation.
    let statedReads = 0;
    const watchedStated = new Proxy([] as readonly AutoMovieKinematicsSurfaceRolling.IStated[], {
      get(target, prop) {
        if (prop === "length" || (typeof prop === "string" && /^\d+$/.test(prop))) ++statedReads;
        return Reflect.get(target, prop, target);
      },
    });
    const noRollIndex = driven.staging.statements.findIndex(({ statement }) => statement.type !== "relation");
    assert.ok(noRollIndex >= 0);
    assert.equal(
      acceptStaged(AutoMovieKinematicsSurfaceRolling.read({
        staging: driven.staging,
        statement: noRollIndex,
        stated: watchedStated,
      })),
      null,
    );
    assert.equal(statedReads, 0);
  });
});
