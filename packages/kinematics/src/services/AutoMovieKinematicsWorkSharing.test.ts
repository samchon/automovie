import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { raiseBoom } from "../internal/test/raiseBoom";
import { stageBases } from "../internal/test/stageBases";

type IPlainBase = stageBases.IPlainBase;
type IPlainWish = stageBases.IPlainWish;
import { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";
import { AutoMovieKinematicsWorkSharing } from "./AutoMovieKinematicsWorkSharing";

type IProps = AutoMovieKinematicsWorkSharing.IProps;
type ICopy = AutoMovieKinematicsWorkSharing.ICopy;
type ISource = AutoMovieKinematicsWorkSharing.ISource;
type Name = Pick<IAutoMovieStagingValue, "of" | "axis">;

/** One driven coordinate of each rig with a value inside its range. */
const JOINTS: readonly { readonly rig: IAutoMovieRig; readonly name: Name; readonly value: number }[] = [
  { rig: EXCAVATOR_RIG, name: { of: "boom" }, value: 20 },
  { rig: TWO_LEGGED_RIG, name: { of: "upper-arm", axis: "x" }, value: 60 },
];

const share = (props: IProps): readonly ISource[] => acceptStaged(AutoMovieKinematicsWorkSharing.share(props));
const typesOf = (sources: readonly ISource[]): readonly string[] => sources.map(({ type }) => type);

/** A place far from all others, turned about the weight. */
function placed(x: number, z: number, degrees: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees) };
}

/** Lay bases for 60 seconds. The spans are written by the test. */
function lay(rigs: readonly IAutoMovieRig[], bases: readonly IPlainBase[], wishes: readonly IPlainWish[]): IProps {
  const staged = stageBases(rigs, rigs.map(() => []), bases, 60, wishes);
  return { ...staged, pieces: acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] })), violations: [], spans: [] };
}

/** Lay bases and find what the wishes miss. */
function find(rigs: readonly IAutoMovieRig[], bases: readonly IPlainBase[], wishes: readonly IPlainWish[]): IProps {
  const laid: IProps = lay(rigs, bases, wishes);
  const { violations, spans } = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    ...laid, masses: [], clearances: [], wanted: [], interval: { start: 0, end: 60 }, last: null,
  }));
  return { ...laid, violations, spans };
}

/** A span around one second that opens some coordinates. */
function around(second: number, half: number, coordinates: readonly number[], body: number = 0): IAutoMovieResolvedSpan {
  return {
    interval: { start: second - half, end: second + half }, violated: { start: second, end: second }, violations: new Int32Array(), statements: new Int32Array(),
    worst: second, seconds: Float64Array.of(second), unknowns: [{ body, root: false, coordinates: Int32Array.from(coordinates) }],
  };
}

function numberOf({ staging }: IProps, { of, axis }: Name): number {
  return staging.bodies[0]!.rig.coordinates.findIndex((one) => one.of === of && (axis === undefined || one.axis === axis));
}

/** Where a link stands with the base and a correction together. */
function placeLink({ staging, pieces }: IProps, corrections: readonly IAutoMovieResolvedPieces[], body: number, link: string, second: number): IAutoMovieVector3 {
  const { rig } = staging.bodies[body]!;
  const both: readonly IAutoMovieResolvedPieces[] = [pieces, corrections].flatMap((some) => some.filter((one) => one.body === body && one.interval.start <= second && second <= one.interval.end).slice(0, 1));
  assert.equal(both.length, 2);
  const sum = (read: (one: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve | null, other: readonly number[]): readonly number[] =>
    both.map(read).reduce((whole: readonly number[], curve) => (curve === null ? whole : evaluateStagedCurve(curve, second).map((one, part) => one + (whole[part] ?? 0))), other);
  const [x, y, z] = sum(({ place }) => place, [0, 0, 0]);
  // A root that no base states stands level.
  const level: number = both.every(({ attitude }) => attitude === null) ? 1 : 0;
  const turn: readonly number[] = sum(({ attitude }) => attitude, [0, 0, 0, level]);
  const [a, b, c, w] = turn.map((part) => part / Math.hypot(...turn));
  const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {},
    pose: {
      body, root: { position: { x: x!, y: y!, z: z! }, rotation: { x: a!, y: b!, z: c!, w: w! } }, velocity: null, rates: null,
      values: Float64Array.from(rig.coordinates, (_, index) =>
        both.reduce((whole, one) => whole + (one.coordinates[index] ? evaluateStagedCurve(one.coordinates[index], second)[0]! : one.still[index]!), 0)),
    },
  }));
  const at: number = 7 * rig.links.findIndex(({ id }) => id === link);
  return { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! };
}

/**
 * Take a correction of every open number over and compare where links stand in both spans,
 * by nothing but the motion of space that the copy states.
 */
function follows(props: IProps, number: number, copy: ICopy, links: readonly (readonly [there: string, here: string])[]): void {
  const { interval, unknowns } = props.spans[copy.span]!;
  const { body, root, coordinates } = unknowns[0]!;
  const curve = (kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
    kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(interval.start, interval.end), coefficients: Float64Array.from(rows.flat()),
  });
  const { length } = props.staging.bodies[body]!.rig.coordinates;
  const corrections: readonly IAutoMovieResolvedPieces[] = [{
    body, interval, holder: -1, still: new Float64Array(length),
    place: root ? curve("place", [[0, 0.03, 0.01, 0], [0, -0.02, 0, 0.004], [0, 0.05, -0.01, 0]]) : null,
    attitude: root ? curve("attitude", [[0, 0.1, 0, 0], [0, 0.05, 0.02, 0], [0, -0.07, 0, 0], [0, 0.01, 0, 0]]) : null,
    coordinates: Array.from({ length }, (_, index) => (coordinates.includes(index) ? curve("scalar", [[0, 3 + index, 1, -0.5]]) : null)),
  }];
  const { staging, spans, pieces } = props;
  const carried = acceptStaged(AutoMovieKinematicsWorkSharing.carry({ staging, spans, pieces, span: number, copy, corrections }));
  const here = spans[number]!;
  assert.deepEqual(carried.map((one) => [one.body, one.interval]), [[here.unknowns[0]!.body, here.interval]]);
  for (const part of [0.1, 0.4, 0.75])
    for (const [there, to] of links) {
      const { x, y, z } = placeLink(props, corrections, body, there, interval.start + part * (interval.end - interval.start));
      const wanted: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(copy.by)({ x: copy.reflected ? -x : x, y, z });
      const found: IAutoMovieVector3 = placeLink(props, carried, here.unknowns[0]!.body, to, here.interval.start + part * (here.interval.end - here.interval.start));
      assert.ok(Math.hypot(found.x - wanted.x, found.y - wanted.y, found.z - wanted.z) < 1e-8, `${there} goes to ${to}`);
    }
}

describe("Work that is the same", (): void => {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 1, end: 5 }, violated: { start: 2, end: 4 }, violations: Int32Array.of(0), statements: new Int32Array(),
    unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(1) }], seconds: Float64Array.of(3), worst: 3,
  };
  const missed = (field: string): IAutoMovieResolvedViolation => ({
    of: { type: "limit", body: "machine", part: "boom", field, limit: { value: 45, unit: "deg" } }, statement: -1, bodies: Int32Array.of(1),
    interval: { start: 2, end: 4 }, worst: 3, remains: { value: 15, unit: "deg" },
  });

  test("a span that comes again is taken over, another one is not", (): void => {
    const { staging, schedule, reads, pieces } = raiseBoom(60);
    const other: IAutoMovieResolvedSpan = { ...span, seconds: Float64Array.of(2.5), worst: 2.5 };
    const sources = share({ staging, schedule, reads, pieces, violations: [missed("range")], spans: [span, span, other] });
    assert.equal(sources[0]?.type, "own");
    assert.ok(sources[1]?.type === "copy" && sources[1].span === 0 && Math.abs(sources[1].later) < 1e-9);
    assert.equal(sources[2]?.type, "own");
  });

  test("a balance and a distance to what is near are solved where they are missed", (): void => {
    const { staging, schedule, reads, pieces } = raiseBoom(60);
    for (const field of ["support", "clearance"])
      assert.deepEqual(typesOf(share({ staging, schedule, reads, pieces, violations: [missed(field)], spans: [span, span] })), ["own", "own"]);
  });

  test("performers of one shape are solved once, wherever, whenever and in whatever order they stand", (): void => {
    for (const { rig, name, value } of JOINTS)
      for (const delays of [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [7, 2, 9, 0, 5, 1, 8, 3, 6, 4]]) {
        const places: readonly IAutoMovieRigidTransform[] = delays.map((delay, body) => placed(1000 * body, -7 * delay, 37 * delay));
        const props: IProps = find(
          delays.map(() => rig),
          places.map((place, body) => ({ body, from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }]]], root: [[0, place], [60, place]], correction: { fade: { before: 1, after: 1 } } })),
          delays.map((delay, body) => ({ ...name, body, from: 10 + 0.3 * delay, least: value, root: true })),
        );
        const sources: readonly ISource[] = share(props);
        assert.equal(sources.length, 10);
        assert.equal(sources.filter(({ type }) => type === "own").length, 1);
        for (const [number, source] of sources.entries()) {
          if (source.type === "own") continue;
          const [there, here] = [props.spans[source.span]!.unknowns[0]!.body, props.spans[number]!.unknowns[0]!.body];
          assert.ok(Math.abs(source.later - 0.3 * (delays[here]! - delays[there]!)) < 1e-9 && Math.abs(source.pace - 1) < 1e-9);
          assert.deepEqual([source.reflected, source.bodies.map(({ of, body, symmetry }) => [of, body, symmetry])], [false, [[there, here, -1]]]);
          const { x, y, z } = AutoMovieGeometryRigidTransform.preparePoint(source.by)(places[there]!.position);
          assert.ok(Math.hypot(x - places[here]!.position.x, y, z - places[here]!.position.z) < 1e-8);
          const last: string = name.of === "boom" ? "stick" : "forearm";
          follows(props, number, source, [[last, last]]);
        }
      }
  });

  test("both sides of a body are solved once, and the answer of one is the mirror of the other", (): void => {
    const names = (side: string): readonly Name[] => [{ of: `${side}-thigh`, axis: "y" }, { of: `${side}-thigh`, axis: "x" }, { of: `${side}-shank`, axis: "bend" }];
    const wish = (side: string, from: number, bound: Pick<IPlainWish, "least" | "most">): IPlainWish => {
      const [own, ...may] = names(side);
      return { ...own!, from, ...bound, may, root: true };
    };
    const place: IAutoMovieRigidTransform = placed(5, 2, 30);
    const halves = (right: Pick<IPlainWish, "least" | "most">): IProps => find([TWO_LEGGED_RIG], [{
      from: 0, to: 60, root: [[0, place], [60, place]], correction: { fade: { before: 1, after: 1 } },
      keys: [[0, [...names("left"), ...names("right")].map((name) => ({ ...name, value: 0 }))]],
    }], [wish("left", 10, { least: 10 }), wish("right", 40, right)]);

    const props: IProps = halves({ most: -10 });
    const [first, second, ...others] = share(props);
    assert.equal(others.length, 0);
    assert.equal(first?.type, "own");
    assert.ok(second?.type === "copy" && second.reflected);
    assert.deepEqual(second.bodies.map(({ of, body, symmetry }) => [of, body, symmetry]), [[0, 0, 0]]);
    for (const [slot, from] of second.bodies[0]!.from.entries())
      assert.equal(props.staging.bodies[0]!.rig.coordinates[second.bodies[0]!.to[slot]!]!.of, props.staging.bodies[0]!.rig.coordinates[from]!.of.replace("left", "right"));
    follows(props, 1, second, [["left-foot", "right-foot"], ["left-shank", "right-shank"], ["pelvis", "pelvis"]]);

    // The same number on the other side is no mirror of it, and neither is another number.
    for (const right of [{ least: 10 }, { most: -11 }]) assert.deepEqual(typesOf(share(halves(right))), ["own", "own"]);
  });

  test("a slower pass is the same where nothing counts in seconds", (): void => {
    const passes = (name: Name, bound: Pick<IPlainWish, "least" | "most">): IProps => {
      const props: IProps = lay([TWO_LEGGED_RIG], [{ from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }]]] }], [10, 40, 50].map((from) => ({ ...name, ...bound, from })));
      const open: readonly number[] = [numberOf(props, name)];
      return { ...props, spans: [around(10, 1, open), around(40, 2, open), around(50, 1, open)] };
    };
    const free: IProps = passes({ of: "upper-arm", axis: "x" }, { least: 60 });
    const sources: readonly ISource[] = share(free);
    assert.deepEqual(sources.map((one) => (one.type === "own" ? null : [one.span, one.pace])), [null, [0, 2], [0, 1]]);
    for (const [number, source] of sources.entries()) if (source.type === "copy") follows(free, number, source, [["forearm", "forearm"]]);

    // The elbow has a greatest speed, and that counts in seconds.
    const bound: IProps = passes({ of: "forearm", axis: "bend" }, { most: -20 });
    assert.deepEqual(share(bound).map((one) => (one.type === "own" ? null : [one.span, one.pace])), [null, null, [0, 1]]);
  });

  test("only a span with a later one of its form is shown through the symmetries of its rig", (): void => {
    const names: readonly Name[] = [{ of: "left-thigh", axis: "x" }, { of: "left-shank", axis: "bend" }, { of: "right-shank", axis: "bend" }];
    const props: IProps = lay([TWO_LEGGED_RIG], [{ from: 0, to: 60, keys: [[0, names.map((name) => ({ ...name, value: 0 }))]] }], []);
    const [thigh, left, right] = names.map((name) => numberOf(props, name)) as [number, number, number];
    const [body] = props.staging.bodies;
    const { symmetries } = body!.rig;
    let count: number = 0;
    const staging: IProps["staging"] = {
      ...props.staging,
      bodies: [{ ...body!, rig: Object.defineProperty({ ...body!.rig }, "symmetries", { enumerable: true, get: () => {
        ++count;
        return symmetries;
      } }) }],
    };
    const ask = (...spans: readonly IAutoMovieResolvedSpan[]): readonly string[] => {
      count = 0;
      return typesOf(share({ ...props, staging, spans }));
    };
    assert.deepEqual(ask(around(10, 1, [left])), ["own"]);
    assert.equal(count, 0);
    // One opens a joint and the other one two, so neither can be an image of the other.
    assert.deepEqual(ask(around(10, 1, [left]), around(40, 1, [thigh, left])), ["own", "own"]);
    assert.equal(count, 0);
    assert.deepEqual(ask(around(10, 1, [left]), around(40, 1, [right])), ["own", "copy"]);
    assert.ok(count > 0);
  });

  test("one link that is longer by a millimetre is another problem, and one that is not read is none", (): void => {
    const longer = (joint: string): IAutoMovieRig => ({
      ...TWO_LEGGED_RIG,
      joints: TWO_LEGGED_RIG.joints!.map((one) => (one.id === joint ? { ...one, frame: { ...one.frame, position: { ...one.frame.position, y: one.frame.position.y - 0.001 } } } : one)),
    });
    const name: Name = { of: "forearm", axis: "bend" };
    const types = (other: IAutoMovieRig): readonly string[] => typesOf(share(find(
      [TWO_LEGGED_RIG, other],
      [0, 1].map((body) => ({ body, from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }]]], correction: { fade: { before: 1, after: 1 } } })),
      [0, 1].map((body) => ({ ...name, body, from: 10, most: -20 })),
    )));
    assert.deepEqual(types(longer("forearm")), ["own", "own"]);
    assert.deepEqual(types(longer("left-foot")), ["own", "copy"]);
  });

  test("a span that reads what another one is about to change stands alone", (): void => {
    const [name, beside]: readonly [Name, Name] = [{ of: "upper-arm", axis: "x" }, { of: "upper-arm", axis: "twist" }];
    const props: IProps = lay(
      [TWO_LEGGED_RIG], [{ from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }, { ...beside, value: 0 }]]] }],
      [10, 40].map((from) => ({ ...name, from, least: 60, may: [beside] })),
    );
    const [open, other] = [[numberOf(props, name)], [numberOf(props, beside)]];
    const spans: readonly IAutoMovieResolvedSpan[] = [around(10, 1, open), around(40, 1, open)];
    assert.deepEqual(typesOf(share({ ...props, spans })), ["own", "copy"]);
    assert.deepEqual(typesOf(share({ ...props, spans: [...spans, around(10.5, 1, other)] })).slice(0, 2), ["own", "own"]);
  });

  test("a correction of a body that the copy does not name is refused", (): void => {
    const { rig, name, value } = JOINTS[0]!;
    const props: IProps = find(
      [rig, rig], [0, 1].map((body) => ({ body, from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }]]], correction: { fade: { before: 1, after: 1 } } })),
      [0, 1].map((body) => ({ ...name, body, from: 10, least: value })),
    );
    const number: number = share(props).findIndex(({ type }) => type === "copy");
    const copy = share(props)[number];
    assert.ok(copy?.type === "copy");
    const { staging, spans, pieces } = props;
    const corrections: readonly IAutoMovieResolvedPieces[] = [{ ...pieces[0]!, body: copy.bodies[0]!.body }];
    assert.equal(AutoMovieKinematicsWorkSharing.carry({ staging, spans, pieces, span: number, copy, corrections }).success, false);
  });

  test("carry scales coordinate coefficients in a single pass without intermediate map clones and preserves edit/restore parity", (): void => {
    const { rig, name, value } = JOINTS[0]!;
    const props: IProps = find(
      [rig, rig],
      [0, 1].map((body) => ({ body, from: 0, to: 60, keys: [[0, [{ ...name, value: 0 }]]], correction: { fade: { before: 1, after: 1 } } })),
      [0, 1].map((body) => ({ ...name, body, from: 10, least: value })),
    );
    const number: number = share(props).findIndex(({ type }) => type === "copy");
    const copy = share(props)[number];
    assert.ok(copy?.type === "copy");
    const { staging, spans, pieces } = props;
    const sourceSpan = spans[copy.span]!;
    const { body, coordinates } = sourceSpan.unknowns[0]!;
    const coordCount = staging.bodies[body]!.rig.coordinates.length;
    const rawCoeffs = Float64Array.of(0, 3, 1, -0.5);
    let mapCalls: number = 0;
    let coeffReads: number = 0;
    const spiedCoeffs = new Proxy(rawCoeffs, {
      get(target, prop) {
        if (prop === "map") ++mapCalls;
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++coeffReads;
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(sourceSpan.interval.start, sourceSpan.interval.end), coefficients: spiedCoeffs,
    };
    const corrections: readonly IAutoMovieResolvedPieces[] = [{
      body, interval: sourceSpan.interval, holder: -1, still: new Float64Array(coordCount), place: null, attitude: null,
      coordinates: Array.from({ length: coordCount }, (_, idx) => (idx === coordinates[0] ? curve : null)),
    }];
    const carried = acceptStaged(AutoMovieKinematicsWorkSharing.carry({ staging, spans, pieces, span: number, copy, corrections }));
    // Single fused loop: zero Float64Array.map calls and each of the 4 coefficients read exactly once.
    assert.equal(mapCalls, 0);
    assert.equal(coeffReads, 4);
    // Edit pace and restore parity.
    const slower = acceptStaged(AutoMovieKinematicsWorkSharing.carry({ staging, spans, pieces, span: number, copy: { ...copy, pace: 2 }, corrections }));
    assert.notDeepEqual(slower, carried);
    const restored = acceptStaged(AutoMovieKinematicsWorkSharing.carry({ staging, spans, pieces, span: number, copy, corrections }));
    assert.deepEqual(restored, carried);
    const mid = (sourceSpan.interval.start + sourceSpan.interval.end) / 2;
    const repeated = {
      ...curve, times: Float64Array.of(sourceSpan.interval.start, mid),
      terminal: Float64Array.of(7), repeats: { count: 2, rise: Float64Array.of(3) },
    };
    const passes = corrections.map((one) => ({
      ...one, coordinates: one.coordinates.map((part) => part === null ? null : repeated),
    }));
    const result = acceptStaged(AutoMovieKinematicsWorkSharing.carry({
      staging, spans, pieces, span: number, copy, corrections: passes,
    }));
    const moved = result[0]!.coordinates.find((one) => one !== null);
    assert.ok(moved);
    assert.deepEqual(moved.terminal, repeated.terminal);
    assert.deepEqual(moved.repeats, repeated.repeats);
    assert.notEqual(moved.terminal, repeated.terminal);
    assert.notEqual(moved.repeats?.rise, repeated.repeats.rise);
    assert.equal(moved.times[1], spans[number]!.interval.start + copy.pace * (mid - sourceSpan.interval.start));
    assert.deepEqual(moved.coefficients, carried[0]!.coordinates.find((one) => one !== null)!.coefficients);
  });
});
