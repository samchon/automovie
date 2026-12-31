import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { correctSpans } from "./correctSpans";
import { correctionRoots } from "./correctionRoots";
import { joinSpan } from "./joinSpan";

const ZERO_VEL = {
  linear: { x: 0, y: 0, z: 0 },
  angular: { x: 0, y: 0, z: 0 },
} as const;

test("a joined coordinate stays free only over the base that states and permits it", () => {
  const interval = { start: 0, end: 4 };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "split", end: atMoment("end"),
    bodies: [placeBody("chain", drawChain("chain", [{ length: 1 }, { length: 1 }]), {}, true)],
    statements: [
      momentAt("start", 0), momentAt("middle", 2), momentAt("end", 4),
      {
        ...baseOf("protect", "chain", spanOf(atMoment("start"), atMoment("end")), [
          { at: atMoment("start"), values: [{ of: "joint-2", value: 0 }] },
        ]),
        correction: { by: [{ body: "chain", of: "joint-2" }] },
      },
      baseOf("free", "chain", spanOf(atMoment("start"), atMoment("middle")), [
        { at: atMoment("start"), values: [{ of: "joint-1", value: 0 }] },
      ]),
    ],
  });
  const pieces: IAutoMovieResolvedPieces[] = [{
    body: 0, interval, holder: -1, coordinates: [null, null], still: new Float64Array(2),
    place: standCurve("place", [0, 0, 0], interval),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }];
  const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
  const permission = correctionRoots(timed, unknowns);
  assert.equal(permission.open(unknowns, 1), unknowns);
  for (const [at, from] of [[2, 2], [3, 3], [3, 1], [1, 3]] as const)
    assert.deepEqual(permission.open(unknowns, at, from), [{ body: 0, root: false, coordinates: Int32Array.of(1) }]);
  const knots: ISolvedKnot[] = [1, 3].map((second) => ({
    second, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(15, 30),
      rates: new Float64Array(2), velocity: ZERO_VEL,
    }] },
  }));
  const joined = joinSpan(timed, { interval, violated: interval, unknowns }, pieces, knots);
  assert.deepEqual(joined.findings, []);
  const sections = (index: number) => joined.corrections.filter((one) => one.coordinates[index])
    .map((one) => one.interval);
  assert.deepEqual(sections(0), [{ start: 0, end: 2 }]);
  assert.deepEqual(sections(1), [interval]);
});

test("a joined correction grows only outside a declared root and keeps its movable joint", (): void => {
  const interval = { start: 0, end: 4 };
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "protected",
    end: atMoment("end"),
    bodies: [placeBody("chain", drawChain("chain", [{ length: 1 }]))],
    statements: [
      momentAt("start", 0), momentAt("enter", 1), momentAt("leave", 3), momentAt("end", 4),
      baseOf("stand", "chain", spanOf(atMoment("enter"), atMoment("leave")), [], {
        root: { in: { type: "world" }, keys: [{ at: atMoment("enter"), place: TRIAL_ORIGIN }] },
      }),
    ],
  });
  const pieces: IAutoMovieResolvedPieces[] = [{
    body: 0, interval, holder: -1, coordinates: [null], still: Float64Array.of(0),
    place: standCurve("place", [0, 0, 0], interval),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }];
  const knots: ISolvedKnot[] = [0.5, 2, 3.5].map((second) => ({
    second, asked: [], parts: [],
    pose: { bodies: [{
      body: 0, root: { ...TRIAL_ORIGIN, position: { x: second === 2 ? 0 : 1, y: 0, z: 0 } },
      values: Float64Array.of(30), rates: Float64Array.of(0), velocity: ZERO_VEL,
    }] },
  }));
  const unknowns = [{ body: 0, root: true, coordinates: Int32Array.of(0) }];
  const permission = correctionRoots(timed, unknowns);
  for (const [from, second] of [[0.5, 3.5], [3.5, 0.5], [0.5, 1], [3, 3.5]] as const)
    assert.deepEqual(permission.open(unknowns, second, from),
      [{ body: 0, root: false, coordinates: Int32Array.of(0) }]);
  assert.equal(permission.open(unknowns, 0.5, 0), unknowns);
  assert.equal(permission.open(unknowns, 3.5, 4), unknowns);
  const joined = joinSpan(timed, {
    interval, violated: { start: 0.5, end: 3.5 },
    unknowns,
  }, pieces, knots);
  assert.deepEqual(joined.findings, []);
  assert.deepEqual(joined.corrections.filter((one) => one.place !== null).map((one) => one.interval),
    [{ start: 0, end: 1 }, { start: 3, end: 4 }]);
  assert.deepEqual(joined.corrections.filter((one) => one.coordinates[0]).map((one) => one.interval), [interval]);
});

function makeCarryScene(
  holdEnd: "mid" | "end",
  holdStart: "begin" | "late" = "begin",
  extra: readonly IAutoMovieStagingStatement[] = [],
): {
  readonly timed: ITimed;
  readonly movement: IMovement;
  readonly holdIndex: number;
} {
  const armA: IAutoMovieRig = drawChain("armA", [{ length: 0.5 }, { length: 0.5 }]);
  const armB: IAutoMovieRig = drawChain("armB", [{ length: 0.5 }, { length: 0.5 }]);
  const box: IAutoMovieRig = createBlockRig({
    id: "box",
    half: { x: 0.1, y: 0.1, z: 0.1 },
    mass: 1,
    sites: [{ id: "grip", frame: TRIAL_ORIGIN, patch: { x: 0.05, z: 0.05 } }],
  });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING,
    id: "join-span-dep",
    end: atMoment("end"),
    bodies: [
      placeBody("armA", armA, { place: TRIAL_ORIGIN }, true),
      placeBody("box", box, {
        place: { position: { x: 0, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }),
      placeBody(
        "armB",
        armB,
        {
          place: { position: { x: 4, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        },
        true,
      ),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("mid", 1),
      momentAt("late", 2),
      momentAt("end", 3),
      {
        type: "relation",
        id: "carry",
        during: spanOf(atMoment(holdStart), atMoment(holdEnd)),
        meet: "frames",
        lead: 1,
        a: { type: "body", body: "armA", frame: "tip" },
        b: { type: "body", body: "box", frame: "grip" },
        hold: {},
      },
      ...extra,
    ],
  });
  const holdIndex: number = timed.staging.statements.findIndex(
    ({ statement }) => statement.type === "relation" && statement.id === "carry",
  );
  const life = { start: 0, end: 3 };
  const stated: readonly IAutoMovieResolvedPieces[] = [
    {
      body: 0,
      interval: life,
      holder: -1,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    },
    {
      body: 1,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [],
      still: new Float64Array(0),
    },
    {
      body: 2,
      interval: life,
      holder: -1,
      place: standCurve("place", [4, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    },
  ];
  const baseMovement: Omit<IMovement, "pieces" | "slips"> = {
    stated,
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
  };
  const played = playMovement(timed, baseMovement);
  assert.equal(played.success, true);
  return { timed, movement: played.value, holdIndex };
}

function makeKnot(second: number, armADeg: number, armBDeg: number, boxY: number): ISolvedKnot {
  const pose: IAutoMovieResolvedPose = {
    bodies: [
      {
        body: 0,
        root: TRIAL_ORIGIN,
        values: Float64Array.of(armADeg, 0),
        velocity: ZERO_VEL,
        rates: Float64Array.of(0, 0),
      },
      {
        body: 1,
        root: { position: { x: 0, y: boxY, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        values: new Float64Array(0),
        velocity: ZERO_VEL,
        rates: new Float64Array(0),
      },
      {
        body: 2,
        root: { position: { x: 4, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        values: Float64Array.of(armBDeg, 0),
        velocity: ZERO_VEL,
        rates: Float64Array.of(0, 0),
      },
    ],
  };
  return { second, pose, asked: [], parts: [] };
}

/** The curves that the box is moved by. */
function rootOf({ corrections }: ReturnType<typeof joinSpan>): readonly unknown[] {
  const found = corrections.filter(({ body, place }) => body === 1 && place !== null);
  assert.ok(found.length > 0);
  return found.map(({ interval, holder, place, attitude }) => ({ interval, holder, place, attitude }));
}

/** Join the span with and without its joints, and compare what the root gets. */
function assertRootAlone(
  timed: ITimed,
  span: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns">,
  knots: readonly ISolvedKnot[],
  movement: IMovement,
): void {
  const alone = { ...span, unknowns: span.unknowns.filter(({ root }) => root) };
  assert.deepEqual(
    rootOf(joinSpan(timed, span, movement.pieces, knots, movement)),
    rootOf(joinSpan(timed, alone, movement.pieces, knots, movement)),
  );
}

describe("joinSpan carried-root replay gating and correctSpans closure replay", (): void => {

  test.each([8, 16])("a bearer before %i held sections checks the intervening locks once", (count) => {
    const { timed, movement, holdIndex } = makeCarryScene("end", "late");
    const begin = timed.schedule.seconds.findIndex((second) => second === 0);
    const mid = timed.schedule.seconds.findIndex((second) => second === 1);
    const short: ITimed = {
      ...timed,
      staging: {
        ...timed.staging,
        bodies: timed.staging.bodies.map((one, i) => i === 0 ? { ...one, from: begin, to: mid } : one),
      },
    };
    const pieces = movement.pieces.flatMap((one) => one.body !== 1 || one.holder !== holdIndex
      ? [one]
      : Array.from({ length: count }, (_, i) => ({
          ...one, interval: { start: 2 + i / count, end: 2 + (i + 1) / count },
        })));
    let visits = 0;
    const locks = Array.from({ length: count }, (_, i) => ({
      statement: holdIndex, get body() { ++visits; return 2; }, coordinate: 0,
      interval: { start: i / count, end: (i + 1) / count }, value: 0, rate: 0,
    }));
    const span = {
      interval: { start: 0, end: 3 }, violated: { start: 0, end: 3 },
      unknowns: [
        { body: 0, root: false, coordinates: Int32Array.of(0) },
        { body: 1, root: true, coordinates: new Int32Array(0) },
      ],
    };
    const knots = [makeKnot(0, 12, 0, 1), makeKnot(1, 12, 0, 1),
      ...Array.from({ length: count + 1 }, (_, i) => makeKnot(2 + i / count, 0, 0, 1))];
    const read = joinSpan(short, span, pieces, knots, { ...movement, pieces, locks });
    assert.deepEqual(read, joinSpan(short, span, pieces, knots, { ...movement, pieces, locks: [] }));
    assert.ok(visits <= 4 * count, `${visits} lock reads`);
  });

  test.each([1, 32, 64])("each of %i handovers reads its incoming piece once and respects a rewritten root", (count): void => {
    const { timed, movement, holdIndex } = makeCarryScene("end", "late");
    const made = movement.made!;
    const old = made.kept;
    const section = old.sections.find((one) => one?.body === 1 && typeof one.by === "number");
    assert.ok(section);
    const source = movement.pieces.find((part) => part.body === 1 && part.holder === holdIndex)!;
    const other = movement.pieces.find((part) => part.body === 2)!;
    // The attachment is at the tip, half a metre above the last link's
    // origin. The joint positions in makeKnot put that tip at world y = 1.
    const tip = 0.5;
    const pieces = Array.from({ length: count }, (_, i) => {
      const interval = { start: 2 + i / count, end: 2 + (i + 1) / count };
      return { ...source, interval, place: standCurve("place", [0, tip + 0.25, 0], interval) };
    });
    const given = pieces.map((part) => ({ ...part, place: standCurve("place", [0, tip, 0], part.interval) }));
    const knots = Array.from({ length: count + 1 }, (_, i) => makeKnot(2 + i / count, 0, 0, 1));
    const span = {
      interval: { start: 0, end: 3 }, violated: { start: 2, end: 3 },
      unknowns: [{ body: 1, root: true, coordinates: new Int32Array(0) }],
    };
    for (const rewritten of [false, true]) {
      let reads: number = 0;
      const countReads = (list: IAutoMovieResolvedPieces[]) => new Proxy(list, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      // The second occurrence of a kept object must not win. A new object, even with the same
      // curves, has already been rewritten and must never be put back to its old base.
      const kept = {
        pieces: countReads([...pieces, ...pieces]),
        given: [...given, ...pieces],
        sections: [...pieces, ...pieces].map((piece) => ({ ...section, interval: piece.interval })),
      };
      const present = pieces.map((part, i) => rewritten && i % 2 === 0 ? { ...part } : part);
      const below = countReads(present.flatMap((part) => [{ ...other, interval: part.interval }, part]));
      const joined = joinSpan(timed, span, below, knots, { ...movement, made: { ...made, kept } });
      assert.ok(reads <= 4 * count, `${reads} base and incoming reads`);
      const expected = present.map((part, i) => part === pieces[i] ? given[i]! : part);
      const alone = joinSpan(timed, span, expected, knots);
      assert.deepEqual(joined, alone);
      assert.equal(joined.corrections.length, count);
      assert.deepEqual(joined.findings, []);
      for (const [i, part] of joined.corrections.entries())
        near(part.place!.coefficients[4]!, rewritten && i % 2 === 0 ? -0.25 : 0, 1e-10, "incoming root");
    }
  });

  for (const bringing of [false, true])
    test(`a solved handover keeps the new holder's frame with a ${bringing ? "turning" : "stationary"} bearer`, (): void => {
      const { timed, movement }: ReturnType<typeof makeCarryScene> = makeCarryScene("end", "late");
      const below: IMovement = bringing ? movement : acceptStaged(playMovement(timed, {
        ...movement,
        stated: movement.stated.map((one: IAutoMovieResolvedPieces): IAutoMovieResolvedPieces =>
          one.body === 0 ? { ...one, coordinates: [standCurve("scalar", [90], one.interval), null] } : one),
      }));
      // Two half-metre links stand along +Y. At the handover a quarter turn
      // about +X puts their tip at +Z, with the grip aligned to the tip.
      const pose: IAutoMovieResolvedPose = makeKnot(2, 90, 0, 0).pose;
      const solved: ISolvedKnot = {
        second: 2, asked: [], parts: [],
        pose: {
          bodies: pose.bodies.map((one: IAutoMovieResolvedPose.IBody): IAutoMovieResolvedPose.IBody =>
            one.body !== 1 ? one : {
              ...one, root: {
                position: { x: 0, y: 0, z: 1 },
                rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
              },
            }),
        },
      };
      const joined: ReturnType<typeof joinSpan> = joinSpan(timed, {
        interval: { start: 0, end: 3 }, violated: { start: 2, end: 2 },
        unknowns: [
          ...(bringing ? [{ body: 0, root: false, coordinates: Int32Array.of(0) }] : []),
          { body: 1, root: true, coordinates: new Int32Array(0) },
        ],
      }, below.pieces, [solved], below);
      assert.deepEqual(joined.findings, []);
      const placed: IMovement = acceptStaged(playMovement(timed, { ...below, corrections: joined.corrections }));
      for (const [second, side] of [[3, "left"], [2, "right"], [2.5, "right"], [2, "left"]] as const) {
        const read: IAutoMovieResolvedPose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: placed.pieces, bodies: [0, 1], second, side,
        }));
        const { position, rotation }: IAutoMovieRigidTransform = read.bodies[1]!.root;
        // The turning bearer goes from 90 to 0 degrees with equal endpoint
        // rates. At halfway the unit-length chain points halfway between Y and Z.
        const y: number = !bringing || second === 2 ? 0 : second === 3 ? 1 : Math.SQRT1_2;
        const z: number = !bringing || second === 2 ? 1 : second === 3 ? 0 : Math.SQRT1_2;
        const expected: IAutoMovieVector3 = { x: 0, y, z };
        const distance: number = timed.staging.staging.tolerance.distance;
        assert.ok(vclose(position, expected, distance), JSON.stringify({ second, side, position, expected }));
        const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
        assert.ok(vclose(along, expected, distance), JSON.stringify({ second, side, along, expected }));
      }
    });

  for (const landing of [true, false])
    test(`a solved ${landing ? "landing" : "release"} at the span border retains only the contact tangent`, () => {
      const { timed, movement } = landing ? makeCarryScene("end", "late") : makeCarryScene("mid");
      const interval = landing ? { start: 2, end: 3 } : { start: 0, end: 1 };
      const second = landing ? 2 : 1;
      const inside = landing ? "right" : "left";
      const outside = landing ? "left" : "right";
      const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      for (const sign of [-1, 1]) {
        const rate = sign * 24;
        const edge = makeKnot(second, 0, 0, 1);
        const moving = makeKnot(second, 0, 0, 1);
        moving.pose.bodies[0]!.rates![0] = rate;
        const joined = joinSpan(timed, { interval, violated: interval, unknowns }, movement.pieces, [
          { ...edge, before: landing ? edge.pose : moving.pose, pose: landing ? moving.pose : edge.pose },
          makeKnot(second + (landing ? 1 : -1), 0, 0, 1),
        ], movement);
        assert.deepEqual(joined.findings, []);
        const played = acceptStaged(playMovement(timed, { ...movement, corrections: joined.corrections }));
        const at = (side: "left" | "right") => acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: played.pieces, bodies: [0], second, side,
        })).bodies[0]!;
        assert.equal(at(outside).values[0], 0);
        assert.equal(at(inside).values[0], 0);
        assert.equal(at(outside).rates![0], 0);
        assert.equal(at(inside).rates![0], rate);
      }
    });

  test("a correction through a release fades only at its stated border or a solved return", (): void => {
    const { timed, movement } = makeCarryScene("mid");
    const below = acceptStaged(playMovement(timed, {
      ...movement,
      stated: movement.stated.map((piece) => piece.body !== 0 ? piece : {
        ...piece,
        coordinates: [lineCurve("scalar", 0, 3, [0], [24]), null],
      }),
    }));
    const at = (played: IMovement, second: number, side: "left" | "right") =>
      acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: played.pieces, bodies: [0], second, side,
      })).bodies[0]!;
    const knot = (second: number, offset: number, rate: number): ISolvedKnot => {
      const value = makeKnot(second, 8 * second + offset, 0, 1);
      return {
        ...value,
        pose: {
          bodies: value.pose.bodies.map((one) => one.body === 0
            ? { ...one, rates: Float64Array.of(8 + rate, 0) }
            : one),
        },
      };
    };
    for (const sign of [-1, 1]) {
      for (const [value, rate] of [[24 * sign, 0], [0, 24 * sign]] as const) {
        const release = knot(1, value, rate);
        const play = (end: number, knots: readonly ISolvedKnot[]): IMovement => {
          const joined = joinSpan(timed, {
            interval: { start: 0, end }, violated: { start: 1, end: 1 },
            unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
          }, below.pieces, knots, below);
          assert.deepEqual(joined.findings, []);
          return acceptStaged(playMovement(timed, { ...below, corrections: joined.corrections }));
        };
        const wide = play(3, [release]);
        const bounded = play(2, [release]);
        const solved = play(3, [knot(2, 0, 0), release]);
        for (const side of ["left", "right"] as const) {
          for (const motion of [wide, bounded, solved]) {
            near(at(motion, 1, side).values[0]!, 8 + value, 1e-9, "release angle");
            near(at(motion, 1, side).rates![0]!, 8 + rate, 1e-9, "release rate");
            near(at(motion, 3, side).values[0]!, 24, 1e-9, "the end of the staging");
          }
          for (const motion of [bounded, solved]) {
            near(at(motion, 2, side).values[0]!, 16, 1e-9, "return angle");
            near(at(motion, 2, side).rates![0]!, 8, 1e-9, "return rate");
          }
          // At the midpoint of the unbroken two-second cubic the value and
          // rate at its start still contribute half and a quarter respectively.
          near(at(wide, 2, side).values[0]!, 16 + value / 2 + rate / 4, 1e-9, "unbounded return angle");
          near(at(wide, 2, side).rates![0]!, 8 - 3 * value / 4 - rate / 4, 1e-9, "unbounded return rate");
        }
      }
    }
  });

  test("a correction keeps what is solved at the begin and the end of a life beside a shorter miss", (): void => {
    const { timed, movement } = makeCarryScene("mid");
    const turn: number = 0.0568;
    const knot = (second: number, value: number, rate: number): ISolvedKnot => {
      const one = makeKnot(second, value, 0, 1);
      return { ...one, pose: { bodies: one.pose.bodies.map((body) => (body.body === 0 ? { ...body, rates: Float64Array.of(rate, 0) } : body)) } };
    };
    const read = (violated: { readonly start: number; readonly end: number }, knots: readonly ISolvedKnot[], second: number) => {
      const { corrections } = joinSpan(timed, {
        interval: { start: 0, end: 3 }, violated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      }, movement.pieces, knots, movement);
      const { pieces } = acceptStaged(playMovement(timed, { ...movement, corrections }));
      return acceptStaged(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second, side: second === 3 ? "left" : "right" })).bodies[0]!;
    };
    // The miss ends 3 ms before the life, and the solved turn goes on to its end.
    const ending = [knot(0.6, turn, 0), knot(2.997, turn, 0), knot(3, turn, 0)];
    for (const second of [2.997, 2.9985, 3]) {
      const { rates, values } = read({ start: 0.6, end: 2.997 }, ending, second);
      near(values[0]!, turn, 1e-9, `turn at ${second} s`);
      near(rates![0]!, 0, 1e-6, `rate at ${second} s`);
    }
    // A joint that is solved in motion at the begin of its life goes on from that rate.
    near(read({ start: 1, end: 2 }, [knot(0, 0, 24), knot(1, 24, 24), knot(2, 48, 24)], 0).rates![0]!, 24, 1e-9, "rate at the begin");
  });

  test("a correction of a root ends where a mass begins to lead it, and goes on where that mass only shares the weight", (): void => {
    const { timed, movement } = makeCarryScene("mid");
    const endOf = (leads: boolean): number => {
      const masses = [{ bodies: Int32Array.of(1), interval: { start: 2, end: 3 }, leads }] as unknown as IMovement["masses"];
      const { corrections } = joinSpan(timed, {
        interval: { start: 1, end: 3 }, violated: { start: 1.5, end: 2 }, unknowns: [{ body: 1, root: true, coordinates: new Int32Array(0) }],
      }, movement.pieces, [makeKnot(1.5, 0, 0, 1.1), makeKnot(2, 0, 0, 1.1)], { ...movement, masses });
      return Math.max(...corrections.map(({ interval }) => interval.end));
    };
    assert.deepEqual([endOf(true), endOf(false)], [2, 3]);
  });

  test("a free base key between two holds keeps its value and rate without moving another axis", (): void => {
    const observed = [];
    for (const mode of ["free", "held", "fade", "within", "rising", "falling"] as const) {
      const crossing = mode === "rising" ? 1 : mode === "falling" ? -1 : 0;
      const from = atMoment("begin");
      const end = atMoment("end");
      const base = baseOf("given", "armA", spanOf(from, end), [0, 1.5, 3].map((t) => ({
        at: atMoment("begin", t), values: [{ of: "joint-1", axis: "turn", value: 8 * t, rate: 8 }],
      })));
      const { timed, movement } = makeCarryScene(mode === "held" ? "end" : "mid", "begin", [
        mode === "fade" ? { ...base, correction: { fade: { before: 2, after: 2 } } } : base,
        ...(mode === "held" ? [] : [meetAt("again", spanOf(atMoment("late"), end),
          onBody("armA", "tip"), onBody("box", "grip"), { lead: 1 })]),
      ]);
      const below = acceptStaged(playMovement(timed, {
        ...movement,
        stated: movement.stated.map((one) => one.body === 0
          ? { ...one, coordinates: [lineCurve("scalar", 0, 3, [0], [24]), null] }
          : one),
      }));
      const scale = mode === "within" ? TRIAL_SETTING.tolerance.angle / 16 : 1;
      const knots = [1, 2].map((second) => {
        // Opposite offsets with flat ends cross zero at 1.5 seconds
        // with a slope of ±6 degrees/s, even though the angle agrees.
        const delta = crossing === 0 ? 2 * scale : crossing * (second === 1 ? -2 : 2);
        const knot = makeKnot(second, 8 * second + delta, 0, 1);
        return { ...knot, pose: { bodies: knot.pose.bodies.map((body) => body.body === 0
          ? { ...body, values: Float64Array.of(body.values[0]!, 9),
              rates: Float64Array.of(crossing === 0 ? 8 + (second === 1 ? 24 : -24) * scale : 8, 0) }
          : body) } };
      });
      const joined = joinSpan(timed, {
        interval: { start: 0, end: 3 }, violated: { start: 1, end: 2 },
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }, below.pieces, knots, below);
      assert.deepEqual(joined.findings, []);
      const played = acceptStaged(playMovement(timed, { ...below, corrections: joined.corrections }));
      const axes = joined.corrections[0]!.coordinates;
      for (const side of ["left", "right"] as const) {
        const at = (second: number) => acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: played.pieces, bodies: [0], second, side,
        })).bodies[0]!;
        for (const { second, pose } of knots) {
          const edge = at(second);
          near(edge.values[0]!, pose.bodies[0]!.values[0]!, 1e-9, "held angle");
          near(edge.rates![0]!, pose.bodies[0]!.rates![0]!, 1e-9, "held rate");
        }
        const middle = at(1.5);
        near(middle.values[1]!, 9, 1e-9, "unkeyed axis");
        near(middle.rates![1]!, 0, 1e-9, "unkeyed rate");
        assert.ok(!axes[1]!.times.includes(1.5));
        // Equal offsets of two degrees and opposite rates of 24 degrees
        // per second give eight degrees at the middle of a one-second cubic.
        const free = mode === "free" || crossing !== 0;
        const expected = free ? 12 : 12 + 8 * scale;
        observed.push({ mode, side, free, expected, value: middle.values[0]!, rate: middle.rates![0]!,
          split: axes[0]!.times.includes(1.5) });
      }
    }
    assert.ok(observed.every(({ free, value, expected, rate, split }) =>
      Math.abs(value - expected) < 1e-9 && Math.abs(rate - 8) < 1e-9 && split === free),
    JSON.stringify(observed));
  });

  test("a correction through a joint stop keeps both sides of its solved angle and rate", (): void => {
    const { timed, movement } = makeCarryScene("end");
    const life = { start: 0, end: 3 };
    const at = (played: IMovement, second: number, side: "left" | "right") =>
      acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, pieces: played.pieces,
        bodies: [0], second, side,
      })).bodies[0]!;
    for (const sign of [-1, 1]) {
      // The first hinge would reach 225 degrees in magnitude at 1.5 s. The
      // other one has no stop on the way and keeps its stated rate throughout.
      const from = (peak: number, prior: IMovement): IMovement => acceptStaged(playMovement(timed, {
        ...prior,
        stated: movement.stated.map((one) => one.body !== 0 ? one : {
          ...one,
          coordinates: [
            {
              ...standCurve("scalar", [0], life),
              coefficients: Float64Array.of(0, sign * peak * 4 / 3, -sign * peak * 4 / 9, 0),
            },
            lineCurve("scalar", 0, 3, [0], [24]),
          ],
        }),
      }));
      const limited: IMovement = from(225, movement);
      const below: IMovement = acceptStaged(playMovement(timed, {
        ...limited, stated: limited.stated.map((one) => one.body === 2 ? { ...one } : one),
      }));
      assert.equal(below.made!.joints.get(0), limited.made!.joints.get(0));
      assert.equal(from(90, below).made!.beforeStops?.has(0) ?? false, false, "the old stop is gone");
      const second: number = 1.5;
      near(at(below, second, "left").values[0]!, sign * 170, 1e-9, "the physical stop before joining");
      const knot: ISolvedKnot = makeKnot(second, sign * 115, 0, 1);
      const joined = joinSpan(timed, {
        interval: life, violated: { start: second, end: second },
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      }, below.pieces, [{
        ...knot,
        pose: {
          bodies: knot.pose.bodies.map((one) => one.body !== 0 ? one : {
            ...one, rates: Float64Array.of(sign * 12, 0),
          }),
        },
      }], below);
      assert.deepEqual(joined.findings, []);
      const played: IMovement = acceptStaged(playMovement(timed, { ...below, corrections: joined.corrections }));
      for (const side of ["left", "right"] as const) {
        const pose = at(played, second, side);
        near(pose.values[0]!, sign * 115, 1e-9, "solved angle");
        near(pose.rates![0]!, sign * 12, 1e-9, "solved rate");
        for (const time of [0, second, 3]) {
          const other = at(played, time, side);
          const outside: boolean = (time === 0 && side === "left") || (time === 3 && side === "right");
          near(other.values[1]!, time * 8, 1e-9, "independent hinge");
          near(other.rates![1]!, outside ? 0 : 8, 1e-9, "independent rate");
          if (time === second) continue;
          near(other.values[0]!, 0, 1e-9, "endpoint angle");
          near(other.rates![0]!, outside ? 0 : sign * (time === 0 ? 300 : -300), 1e-9, "endpoint rate");
        }
      }
    }
  });

  test("a body unrelated to a held root leaves the difference of the root as it is", (): void => {
    const { timed, movement } = makeCarryScene("end");
    const span: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns"> = {
      interval: { start: 0, end: 3 },
      violated: { start: 0, end: 3 },
      unknowns: [
        { body: 2, root: false, coordinates: Int32Array.of(0) },
        { body: 1, root: true, coordinates: new Int32Array(0) },
      ],
    };
    const knots: readonly ISolvedKnot[] = [
      makeKnot(0, 0, 15, 1.0),
      makeKnot(3, 0, 15, 1.0),
    ];
    assertRootAlone(timed, span, knots, movement);
  });

  test("a bearer that moves only before the held window leaves the root difference as it is", (): void => {
    const { timed, movement } = makeCarryScene("end", "late");
    // Give armA a short life [0, 1] in schedule indices so its coordCorrection spans [0, 1] while
    // box's held root in the same span spans [2, 3] (holder >= 0).
    const beginIdx: number = timed.schedule.seconds.findIndex((s) => s === 0);
    const midIdx: number = timed.schedule.seconds.findIndex((s) => s === 1);
    const shortBearerTimed: ITimed = {
      ...timed,
      staging: {
        ...timed.staging,
        bodies: timed.staging.bodies.map((b, idx) =>
          idx === 0 ? { ...b, from: beginIdx, to: midIdx } : b,
        ),
      },
    };
    const span: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns"> = {
      interval: { start: 0, end: 3 },
      violated: { start: 0, end: 3 },
      unknowns: [
        { body: 0, root: false, coordinates: Int32Array.of(0) },
        { body: 1, root: true, coordinates: new Int32Array(0) },
      ],
    };
    const knots: readonly ISolvedKnot[] = [
      makeKnot(0, 12, 0, 1.0),
      makeKnot(1, 12, 0, 1.0),
      makeKnot(2, 0, 0, 1.0),
      makeKnot(3, 0, 0, 1.0),
    ];
    assert.ok(movement.pieces.some((p) => p.body === 1 && p.holder >= 0));
    assertRootAlone(shortBearerTimed, span, knots, movement);
  });

  test("a root is joined to what the moved bearer carries, as over a movement with all of its corrections", (): void => {
    const { timed, movement } = makeCarryScene("end");
    const span: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns"> = {
      interval: { start: 0, end: 3 },
      violated: { start: 0, end: 3 },
      unknowns: [
        { body: 0, root: false, coordinates: Int32Array.of(0) },
        { body: 2, root: false, coordinates: Int32Array.of(0) },
        { body: 1, root: true, coordinates: new Int32Array(0) },
      ],
    };
    const knots: readonly ISolvedKnot[] = [
      makeKnot(0, 20, 30, 0.94),
      makeKnot(3, 20, 30, 0.94),
    ];
    const joined = joinSpan(timed, span, movement.pieces, knots, movement);
    const moved: IMovement = acceptStaged(playMovement(timed, {
      ...movement, corrections: [...movement.corrections, ...joined.corrections.filter((one) => one.place === null)],
    }));
    const over = joinSpan(timed, { ...span, unknowns: span.unknowns.filter(({ root }) => root) }, moved.pieces, knots, moved);
    assert.deepEqual(rootOf(joined), rootOf(over));
  });

  test("correctSpans replays only the relevant dependency closure of other spans and omits unrelated bodies", (): void => {
    // 3 fixed articulated arms: armA (body 0), armC (body 1, whose goal is stated in armA's tip frame,
    // so armC depends on armA), and armB (body 2, completely independent).
    // All 3 produce separate spans; when solving armC's span, otherCorrections has [armA, armB] while
    // relevantOther has ONLY [armA] — playMovement must replay ONLY [armA], never unrelated armB!
    const armA: IAutoMovieRig = drawChain("armA", [{ length: 0.5 }, { length: 0.5 }]);
    const armC: IAutoMovieRig = drawChain("armC", [{ length: 0.5 }, { length: 0.5 }]);
    const armB: IAutoMovieRig = drawChain("armB", [{ length: 0.5 }, { length: 0.5 }]);
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING,
      id: "correct-spans-closure",
      end: atMoment("end"),
      bodies: [
        placeBody("armA", armA, { place: TRIAL_ORIGIN }, true),
        placeBody(
          "armC",
          armC,
          { place: { position: { x: 0, y: 0, z: 0.2 }, rotation: TRIAL_ORIGIN.rotation } },
          true,
        ),
        placeBody(
          "armB",
          armB,
          { place: { position: { x: 4, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
          true,
        ),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("mid", 1),
        momentAt("end", 2),
        {
          type: "goal",
          id: "aimA",
          when: { type: "moment", at: atMoment("mid") },
          aim: {
            type: "frame",
            in: { type: "world" },
            frame: { type: "body", body: "armA", frame: "tip" },
            hold: {
              x: { type: "open" },
              y: { type: "open" },
              z: { type: "held", value: 0.2 },
              turnX: { type: "open" },
              turnY: { type: "open" },
              turnZ: { type: "open" },
            },
          },
        },
        {
          type: "goal",
          id: "aimB",
          when: { type: "moment", at: atMoment("mid") },
          aim: {
            type: "frame",
            in: { type: "world" },
            frame: { type: "body", body: "armB", frame: "tip" },
            hold: {
              x: { type: "open" },
              y: { type: "open" },
              z: { type: "held", value: 0.2 },
              turnX: { type: "open" },
              turnY: { type: "open" },
              turnZ: { type: "open" },
            },
          },
        },
        {
          type: "goal",
          id: "aimC",
          when: { type: "moment", at: atMoment("mid") },
          aim: {
            type: "frame",
            in: { type: "body", body: "armA", frame: "tip" },
            frame: { type: "body", body: "armC", frame: "tip" },
            hold: {
              x: { type: "open" },
              y: { type: "open" },
              z: { type: "held", value: 0.1 },
              turnX: { type: "open" },
              turnY: { type: "open" },
              turnZ: { type: "open" },
            },
          },
        },
      ],
    });
    const life = { start: 0, end: 2 };
    const stated: readonly IAutoMovieResolvedPieces[] = [
      {
        body: 0,
        interval: life,
        holder: -1,
        place: standCurve("place", [0, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life),
        coordinates: [null, null],
        still: new Float64Array(2),
      },
      {
        body: 1,
        interval: life,
        holder: -1,
        place: standCurve("place", [0, 0, 0.2], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life),
        coordinates: [null, null],
        still: new Float64Array(2),
      },
      {
        body: 2,
        interval: life,
        holder: -1,
        place: standCurve("place", [4, 0, 0], life),
        attitude: standCurve("attitude", [0, 0, 0, 1], life),
        coordinates: [null, null],
        still: new Float64Array(2),
      },
    ];
    const startPlayed = playMovement(timed, {
      stated,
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
    });
    assert.equal(startPlayed.success, true);

    const beginIdx: number = timed.schedule.seconds.findIndex((s) => s === 0);
    const endIdx: number = timed.schedule.seconds.findIndex((s) => s === 2);
    const singleStepTimed: ITimed = {
      ...timed,
      steps: [
        {
          stretches: [
            { body: 0, from: beginIdx, to: endIdx },
            { body: 1, from: beginIdx, to: endIdx },
            { body: 2, from: beginIdx, to: endIdx },
          ],
          runs: [],
          after: new Int32Array(0),
        },
      ],
    };
    // Each solve of a pose tells which bodies the movement below it has corrected already.
    const belowSolves: (readonly number[])[] = [];
    const isMoved = ({ body, values }: { readonly body: number; readonly values: Float64Array }): boolean =>
      values.some((value, index) => value !== stated[body]!.still[index]);
    const passes: ITimed["passes"] = {
      ...singleStepTimed.passes,
      solvePose: (unit, props) => {
        belowSolves.push(props.near.bodies.filter(isMoved).map(({ body }) => body));
        return singleStepTimed.passes.solvePose(unit, props);
      },
    };
    const res = correctSpans({ ...singleStepTimed, passes }, startPlayed.value, 0, [], { growths: 2, known: [] });
    assert.equal(res.success, true);
    assert.equal(res.value.works.length, 3, `expected 3 spans (armA, armB, armC), got ${res.value.works.length}`);
    // The aim of armC is stated on armA, so it is solved over the corrected armA. Nothing is solved over armB.
    assert.ok(belowSolves.some((bodies) => bodies.includes(0)), JSON.stringify(belowSolves));
    assert.ok(belowSolves.every((bodies) => !bodies.includes(2)), JSON.stringify(belowSolves));
  });
});
