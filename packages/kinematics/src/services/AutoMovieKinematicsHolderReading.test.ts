import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { createPersonGlass } from "../internal/test/trial/createPersonGlass";
import { withTimed } from "../internal/test/trial/withTimed";
import { AutoMovieKinematicsHolderReading } from "./AutoMovieKinematicsHolderReading";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

/** The frame of a link, or of the world for the body -1. */
const on = (body: number, link: number = body < 0 ? -1 : 0): IAutoMovieResolvedFrame => ({
  type: "fixed", body, link, site: -1,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});
const RIGS: readonly IAutoMovieRig[] = [GROUND_RIG, TWO_LEGGED_RIG, EXCAVATOR_RIG, FOUR_LEGGED_RIG, GROUND_RIG];
const crowd = (count: number, isFixed: boolean = true): readonly relateBodies.IBody[] =>
  Array.from({ length: count }, (_, index) => ({ rig: RIGS[index]!, id: `body-${index}`, fixed: isFixed && index === 0 }));

/** The holder of each phase of one body, by the id of the relation, and `null` for the world. */
const holdersOf = (related: relateBodies.IRelated, body: number): readonly (string | null)[] =>
  acceptStaged(AutoMovieKinematicsHolderReading.read(related))
    .filter((one) => one.body === body)
    .map((one) => related.staging.statements[one.holder]?.address.path[0] ?? null);

describe("Who holds a body", (): void => {
  for (const [height, mass] of [[1.75, 70], [1.55, 52]] as const)
    for (const variant of ["base", "bare"] as const)
      test(`glass handover separates active grips and the carrying frame at ${height} m with ${variant}`, () => {
        withTimed(createPersonGlass(height, mass, variant), ({ staging, schedule }) => {
          const glass = staging.bodies.findIndex(({ id }) => id === "glass");
          const rows = acceptStaged(AutoMovieKinematicsHolderReading.read({ staging, schedule }))
            .filter(({ body }) => body === glass);
          const name = (index: number) => staging.statements[index]?.address.path.at(-1) ?? null;
          const holders = ["tableA", "rightHolds", "leftHolds", "tableB"];
          for (const [second, active, expected] of [
            [0.6, ["tableA"], "tableA"],
            [1.235, ["tableA", "rightHolds"], "tableA"],
            [1.8, ["rightHolds"], "rightHolds"],
            [2.5, ["rightHolds", "leftHolds"], null],
            [3.5, ["leftHolds"], "leftHolds"],
            // Table B leaves yaw open. The whole grip still determines the carrying frame.
            [4.405, ["leftHolds", "tableB"], "leftHolds"],
            [5, ["tableB"], "tableB"],
          ] as const) {
            const phase = schedule.phases.findIndex(({ interval }) => interval.start <= second && second < interval.end);
            const row = rows.find((entry) => entry.phase === phase);
            assert.ok(row, String(second));
            const relations = Array.from(schedule.phases[phase]!.relations, name);
            assert.deepEqual(holders.filter((id) => relations.includes(id)), active);
            assert.equal(name(row.holder), expected, String(second));
            assert.deepEqual(Array.from(row.relations, name), expected === null ? active : [expected]);
          }
        });
      });

  const read = (declared: IAutoMovieStaging, last: number): readonly [staging: IAutoMovieResolvedStaging, held: readonly AutoMovieKinematicsHolderReading.IHeld[]] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return [staging, acceptStaged(AutoMovieKinematicsHolderReading.read({ staging, schedule: cutStaged(staging, last) }))];
  };

  test("a thing that is taken changes its holder, and never holds who took it", (): void => {
    const [staging, held] = read(PERSON_LIFTS_STAGING, 4);
    const names = held.filter((one) => one.body === 2).map((one) => staging.statements[one.holder]?.address.path.at(-1) ?? null);
    assert.equal(names[0], "crate-rests");
    assert.equal(names.at(-1), "holds");
    const holds: number = staging.statements.findIndex((one) => one.address.path.at(-1) === "holds");
    assert.ok(held.every((one) => one.body !== 1 || one.holder !== holds));
  });

  test("a body on several contacts of one link is curved in this link, and all of them are named", (): void => {
    for (const [declared, last] of [[PERSON_LIFTS_STAGING, 4], [EXCAVATOR_DIGS_STAGING, 7]] as const) {
      const [, held] = read(declared, last);
      const mine = held.filter((one) => one.body === 1);
      assert.ok(mine.length > 0 && mine.every((one) => one.relations.length >= 2 && one.holder === one.relations[0]));
    }
  });

  test("a glass goes from a table to one hand and to the other, and is in the world while two lead it whole", (): void => {
    for (const [taker, first, second, stated] of [[1, 2, 4, 1], [2, 1, 3, 1], [3, 1, 2, 1], [1, 2, 4, null]] as const) {
      const lead: Pick<relateBodies.IRelation, "lead"> = stated === null ? {} : { lead: stated };
      const related: relateBodies.IRelated = relateBodies({
        end: 5,
        bodies: [
          { rig: GROUND_RIG, fixed: true }, { rig: RIGS[taker]!, id: "taker" }, { rig: GROUND_RIG, id: "table", fixed: true }, { rig: GROUND_RIG, id: "glass" },
        ],
        relations: [
          { id: "sits", a: on(0), b: on(1) },
          { id: "stands", a: on(2), b: on(3), to: 1.26, ...lead },
          { id: "right", a: on(1, first), b: on(3), from: 1.21, to: 2.66, ...lead },
          { id: "left", a: on(1, second), b: on(3), from: 2.36, to: 4.43, ...lead },
          { id: "again", a: on(2), b: on(3), from: 4.38, ...lead },
        ],
      });
      // Without a stated lead the table, which is fixed, leads before a hand.
      const [taken, put] = stated === null ? ["stands", "again"] : [null, null];
      assert.deepEqual(holdersOf(related, 3), ["stands", taken, "right", null, "left", put, "again"]);
      assert.deepEqual(new Set(holdersOf(related, 1)), new Set(["sits"]));
    }
  });

  test("shares that are parts give the world and name every giver, whoever stated them", (): void => {
    const half = { keys: [{ at: { type: "instant", id: "half" }, value: 0.5 }] } as const;
    for (const [one, other] of [[0.7, 0.3], [half, half]] as const) {
      const related: relateBodies.IRelated = relateBodies({
        bodies: crowd(4), end: 2,
        relations: [
          { id: "a", a: on(0), b: on(1) }, { id: "b", a: on(0), b: on(2) },
          { id: "c", a: on(1, 2), b: on(3), lead: one }, { id: "d", a: on(2, 2), b: on(3), lead: other },
        ],
      });
      const [held] = acceptStaged(AutoMovieKinematicsHolderReading.read(related)).filter((row) => row.body === 3);
      assert.deepEqual(held, { body: 3, phase: 0, holder: -1, relations: Int32Array.of(2, 3) });
    }
  });

  test("two contacts on one link are one holder, and on two links they are none", (): void => {
    for (const [first, second, holder] of [[3, 3, "one"], [3, 2, null]] as const) {
      const related: relateBodies.IRelated = relateBodies({
        bodies: crowd(4), end: 2,
        relations: [{ id: "stands", a: on(0), b: on(2) }, { id: "one", a: on(2, first), b: on(3), lead: 1 }, { id: "two", b: on(2, second), a: on(3), lead: 0 }],
      });
      assert.deepEqual(holdersOf(related, 3), [holder]);
    }
  });

  test("a leader that names no link, or is the world, leaves the body in the world", (): void => {
    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 1, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const mean: IAutoMovieResolvedFrame = {
      type: "derived", of: [on(1, 1), on(1, 2)], bodies: new Int32Array(0), statements: new Int32Array(0), moment: -1,
      rule: { type: "between", members: [{ frame: { type: "world" }, weight: 1 }, { frame: { type: "world" }, weight: 1 }] },
    };
    for (const a of [loose, mean, on(-1)]) {
      const related: relateBodies.IRelated = relateBodies({
        bodies: crowd(3), end: 1, relations: [{ id: "stands", a: on(0), b: on(1) }, { id: "led", a, b: on(2) }],
      });
      const held = acceptStaged(AutoMovieKinematicsHolderReading.read(related)).find((one) => one.body === 2);
      assert.deepEqual(held, { body: 2, phase: 0, holder: -1, relations: Int32Array.of(1) });
    }
  });

  test("in a ring of bodies that lead each other the last one is in the world", (): void => {
    for (const ring of [[0, 1], [1, 0], [0, 1, 2], [2, 1, 0], [1, 3, 0, 2]]) {
      const related: relateBodies.IRelated = relateBodies({
        bodies: crowd(ring.length, false), end: 1,
        relations: ring.map((body, index) => ({ id: `r-${index}`, a: on(body), b: on(ring[(index + 1) % ring.length]!), lead: 1 })),
      });
      const held = acceptStaged(AutoMovieKinematicsHolderReading.read(related));
      assert.deepEqual(held.filter((one) => one.holder < 0).map((one) => one.body), [ring.length - 1]);
    }
  });

  test("a body that holds itself or that nothing touches is in the world, and one that does not exist is left out", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 3,
      bodies: [{ rig: TWO_LEGGED_RIG }, { rig: GROUND_RIG, id: "late", from: 1, to: 2 }, { rig: EXCAVATOR_RIG, from: 4, to: 5 }],
      relations: [{ id: "folds", a: on(0, 1), b: on(0, 2) }],
    });
    const none: Int32Array = new Int32Array(0);
    assert.deepEqual(acceptStaged(AutoMovieKinematicsHolderReading.read(related)), [
      ...[0, 1, 2].map((phase) => ({ body: 0, phase, holder: -1, relations: none })), { body: 1, phase: 1, holder: -1, relations: none },
    ]);
  });

  test("one pose without length has its holders", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      bodies: crowd(4), end: 0, relations: [{ id: "stands", a: on(0), b: on(1) }, { id: "holds", a: on(1, 3), b: on(3) }],
    });
    assert.deepEqual([1, 2, 3].map((body) => holdersOf(related, body)), [["stands"], [null], ["holds"]]);
  });

  test("a horse on a barge that turns, and the bucket on its neck, keep their distances with one constant piece each", (): void => {
    const related: relateBodies.IRelated = relateBodies({
      end: 10, bodies: [{ rig: GROUND_RIG, id: "barge" }, { rig: FOUR_LEGGED_RIG, id: "horse" }, { rig: GROUND_RIG, id: "bucket" }],
      relations: [
        ...[4, 6, 8, 10].map((foot): relateBodies.IRelation => ({ id: `foot-${foot}`, a: on(0), b: on(1, foot), lead: 1 })),
        { id: "hangs", a: on(1, 2), b: on(2), lead: 1 },
      ],
    });
    assert.deepEqual([0, 1, 2].map((body) => holdersOf(related, body)), [[null], ["foot-4"], ["hangs"]]);

    // A turn by 90 degrees about the upright in 10 s, so half of its angle grows by a fortieth of pi in each.
    const half: number = Math.PI / 40;
    const attitude: IAutoMovieStagedCurve = { kind: "attitude", width: 4, times: Float64Array.from({ length: 11 }, (_, second) => second), coefficients: new Float64Array(160) };
    for (let second: number = 0; second < 10; ++second) {
      const [from, to] = [half * second, half * (second + 1)];
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(attitude.coefficients, 16 * second + 4, 1, Math.sin(from), half * Math.cos(from), Math.sin(to), half * Math.cos(to));
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(attitude.coefficients, 16 * second + 12, 1, Math.cos(from), -half * Math.sin(from), Math.cos(to), -half * Math.sin(to));
    }
    const place: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, 3.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) };
    const pieces: readonly IAutoMovieResolvedPieces[] = standBodies(related, [[0, 0, 0], [1, 1.1, 2], [1.2, 1.5, 3.1]].map(([x, y, z]) =>
      ({ position: { x: x!, y: y!, z: z! }, rotation: { x: 0, y: 0, z: 0, w: 1 } }))).map((one) => (one.body === 0 ? { ...one, place, attitude } : one));
    const motion: IAutoMovieStagedMotion = acceptStaged(AutoMovieKinematicsMotionWriting.write({ ...related, pieces, loose: [], events: [] }));
    assert.deepEqual(motion.bodies.map(({ placements }) => placements.map((one) => (one.type === "held" ? one.body : -1))), [[-1], [0], [1]]);
    for (const { placements } of motion.bodies.slice(1))
      for (const number of [placements[0]!.place, placements[0]!.attitude]) {
        const { times, coefficients } = motion.curves[number]!;
        assert.equal(times.length, 2);
        assert.ok(coefficients.every((one, index) => index % 4 === 0 || one === 0));
      }

    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const apart = (second: number): readonly number[] => {
      const roots = player.read({ second }).bodies.map((body) => (body.type === "present" ? body.frames : new Float64Array(0)));
      return [[0, 1], [0, 2], [1, 2]].map(([a, b]) => Math.hypot(...[0, 1, 2].map((axis) => roots[a!]![axis]! - roots[b!]![axis]!)));
    };
    const begin: readonly number[] = apart(0);
    for (let index: number = 0; index <= 1000; ++index)
      apart(index / 100).forEach((one, pair) => assert.ok(Math.abs(one - begin[pair]!) <= 1e-12 * begin[pair]!));
  });

  test("read scales linearly across N=8 vs 2N=16 relations and preserves edit/restore parity", (): void => {
    const measure = (count: number): number => {
      const related: relateBodies.IRelated = relateBodies({
        end: count,
        bodies: [{ rig: GROUND_RIG, id: "base" }, { rig: TWO_LEGGED_RIG, id: "actor" }],
        relations: Array.from({ length: count }, (_, i) => ({
          id: `step-${i}`, a: on(0), b: on(1, 0), from: i, to: i + 1, lead: 1,
        })),
      });
      let phaseReads = 0;
      const watchedSchedule = {
        ...related.schedule,
        phases: new Proxy(related.schedule.phases, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++phaseReads;
            const v = Reflect.get(target, prop, target);
            return typeof v === "function" ? v.bind(target) : v;
          },
        }),
      };
      const first = acceptStaged(AutoMovieKinematicsHolderReading.read({ staging: related.staging, schedule: watchedSchedule }));
      assert.ok(first.length > 0);
      return phaseReads;
    };
    const r8 = measure(8);
    const r16 = measure(16);
    assert.ok(r8 > 0);
    assert.ok(r16 <= 2 * r8 + 4);

    // Edit and restore parity against fresh read.
    const baseRelated = relateBodies({
      end: 2,
      bodies: [{ rig: GROUND_RIG, id: "base" }, { rig: TWO_LEGGED_RIG, id: "actor" }],
      relations: [{ id: "hold", a: on(0), b: on(1, 0), lead: 1 }],
    });
    const editedRelated = relateBodies({
      end: 2,
      bodies: [{ rig: GROUND_RIG, id: "base" }, { rig: TWO_LEGGED_RIG, id: "actor" }],
      relations: [{ id: "hold", a: on(0), b: on(1, 0), lead: 0 }],
    });
    const initial = acceptStaged(AutoMovieKinematicsHolderReading.read(baseRelated));
    const edited = acceptStaged(AutoMovieKinematicsHolderReading.read(editedRelated));
    const restored = acceptStaged(AutoMovieKinematicsHolderReading.read(baseRelated));
    assert.notDeepEqual(edited, initial);
    assert.deepEqual(restored, initial);
  });
});
