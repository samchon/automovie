import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedPieces,
  IAutoMovieStaging,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { InstantList } from "../staged-motion/InstantList";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { playInLegs } from "../test/playInLegs";
import { createStepCounter } from "../test/trial/countSteps";
import { assertHasKnots, assertKnotSides, readBodySide } from "../test/trial/curveSides";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IEditionLeg } from "./IEditionLeg";
import type { IPlayedLegs } from "./IPlayedLegs";
import { compileStagingMotion } from "./compileStagingMotion";
import { draftWindow } from "./draftWindow";
import { keepDraft } from "./keepDraft";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { preparePlannedHorizon } from "./preparePlannedHorizon";
import { reportPlayed } from "./reportPlayed";

type Played = ReturnType<typeof playInLegs>;

/** The cart has come as many metres along its way. It drives 4 m in 4 s, evenly to both sides of the middle. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within", within: { least: metres },
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
});
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});
const goes = (id: string, body: string, at: IAutoMovieInstantReference, x: number): IAutoMovieStagingStatement =>
  goalOnPlace(id, at, onBody(body), { x, y: 0, z: 0 });

/** The drive without its crate, with a second box 1 m to the other side. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  const rig = createBlockRig({ id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  return {
    ...drive,
    bodies: [
      ...drive.bodies.filter(({ id }) => id !== "crate"),
      placeBody("other", rig, { place: { position: { x: -1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
  };
};

const numberOf = ({ timed }: Played, body: string): number => timed.staging.bodies.findIndex(({ id }) => id === body);
const entriesOf = (played: Played, body: string): readonly IAutoMovieResolvedPieces[] =>
  played.played.movement.pieces.filter((one) => one.body === numberOf(played, body));

/** The curves of a body up to a second. */
const upTo = (played: Played, body: string, second: number): readonly IAutoMovieResolvedPieces[] =>
  entriesOf(played, body)
    .filter(({ interval }) => interval.start < second)
    .map((one) => AutoMovieKinematicsMovementJoining.cut(one, { start: one.interval.start, end: Math.min(one.interval.end, second) }));

/** Metres along X at which a body is. */
const readX = (played: Played, body: string, second: number): number => {
  const entry = entriesOf(played, body).find(({ interval }) => interval.start < second && second <= interval.end);
  assert.ok(entry !== undefined && entry.place !== null, `${body} has no place at ${second} s.`);
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(entry.place, second, "left", place);
  return place[0]!;
};

/**
 * Play a staging in legs with the original edition records, an optional passes override and
 * per-body step counts from the progress reports.
 */
const playCounted = (
  staging: IAutoMovieStaging,
  edition: readonly IEditionLeg[] = [],
  passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses(),
): {
  readonly value: IPlayedLegs;
  readonly counter: ReturnType<typeof createStepCounter>;
  readonly legs: readonly { readonly second: number; readonly bodies: readonly string[] }[];
} => {
  const counter = createStepCounter();
  const legs: { second: number; bodies: string[] }[] = [];
  const opened = AutoMovieKinematicsStagingOpening.read({
    passes, staging, rig: () => assert.fail("Every rig is inline."),
  });
  assert.ok(opened.success);
  const rigs = Object.fromEntries(opened.value.staging.bodies.map(({ id, rig }) => [id, rig]));
  const readLeg = (decided: readonly IAutoMovieResolvedDecision[]) => {
    if (decided.length === 0) return { success: true as const, value: opened.value };
    const again = passes.readStaging(`${staging.id}/${decided.length}`, { staging, rigs, decided });
    assert.ok(again.success);
    const reads = passes.findReads(`${staging.id}/${decided.length}`, { staging: again.value });
    assert.ok(reads.success);
    return { success: true as const, value: { staging: again.value, reads: reads.value } };
  };
  const given = playLegs({
    passes, edition, read: readLeg,
    play: (asked, seen) => {
      let bodies: string[] = [];
      const counted = counter.wrap({
        ...asked,
        open: (timed) => {
          const openedLeg = asked.open(timed);
          bodies = [...openedLeg.bodies].map((body) => timed.staging.bodies[body]!.id);
          return openedLeg;
        },
      });
      const played = playLeg(counted, seen);
      legs.push({ second: asked.leg.second, bodies });
      return played;
    },
    write: (timed, movement, loose, end, ties, point) => AutoMovieKinematicsMovementWriting.write(
      timed,
      movement,
      {
        name: staging.id,
        loose,
        ...(end === undefined ? {} : { end }),
        ...(ties ? { ties } : {}),
        ...(point ? { point } : {}),
      },
    ),
    draft: (timed, movement, loose, end) => AutoMovieKinematicsMovementWriting.write(
      timed,
      movement,
      { name: null, loose, ...(end === undefined ? {} : { end }) },
    ),
  });
  assert.ok(
    given.success,
    given.success ? "" : JSON.stringify(given.errors.map(({ segments, reason }) => ({ segments, reason }))),
  );
  return { value: given.value, counter, legs };
};

/** The pieces of a body in a played result with edition legs. */
const entriesIn = (played: IPlayedLegs, body: string): readonly IAutoMovieResolvedPieces[] => {
  const number = played.timed.staging.bodies.findIndex(({ id }) => id === body);
  return played.played.movement.pieces.filter((one) => one.body === number);
};

/** A stone that falls onto a stand on a pin, sticking when it lands; options edit the setup. */
const stickStage = (options: {
  readonly gap?: number;
  readonly meeting?: boolean;
  readonly pathLength?: number;
  readonly meetingEnd?: number | null;
  readonly earlyDecision?: boolean;
} = {}): IAutoMovieStaging => {
  const { gap = 0.1, meeting = true, pathLength = 4, meetingEnd = null, earlyDecision = false } = options;
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
  const drive = createDrive([]);
  const place = { position: { x: 3, y: 4.8 - gap, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
  const whole = spanOf(atMoment("begin"), atMoment("end"));
  const path = drive.statements[3];
  assert.ok(path?.type === "path");
  const drives: IAutoMovieStagingStatement = {
    ...path,
    course: {
      type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
      points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: pathLength } }],
    },
  };
  return {
    ...drive, id: "sticks",
    bodies: [
      drive.bodies[0]!,
      placeBody("stone", rig, { place: { position: { x: 3, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      placeBody("pin", pin, { place }, true),
      placeBody("stand", rig, { place }),
      ...(earlyDecision ? [placeBody("marker", rig, { place: { position: { x: 10, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } })] : []),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      ...(meetingEnd === null ? [] : [momentAt("letGo", meetingEnd)]),
      ...(earlyDecision ? [momentAt("early", 0.05)] : []),
      drives,
      ...(meetingEnd === null ? [] : [{
        type: "influence" as const, id: "pushes", when: spanOf(atMoment("letGo"), atMoment("end")),
        law: { type: "field" as const, on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 0, y: -2, z: 0 } },
      }]),
      { type: "relation", id: "holds", during: whole, a: onBody("pin"), b: onBody("stand"), meet: "frames" },
      ...(meeting ? [{
        type: "meeting" as const, id: "lands",
        during: meetingEnd === null ? whole : spanOf(atMoment("begin"), atMoment("letGo")),
        a: { bodies: ["stand"] }, b: { bodies: ["stone"] }, law: { type: "stick" as const },
      }] : []),
      ...(earlyDecision ? [{
        type: "choice", id: "earlyChoice", at: atMoment("early"),
        groups: [{
          id: "go",
          when: {
            type: "within", within: { least: -1 },
            measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
          },
          statements: [goalOnPlace("moves", atMoment("early", 1), onBody("marker"), { x: 11, y: 0, z: 0 })],
        }],
      } satisfies IAutoMovieStagingStatement] : []),
    ],
  };
};

describe("A loose run across a cancellation", (): void => {
  /** Either the pin holds the block until the cut or a field pushes it as it falls. */
  function falling(held: boolean): IAutoMovieStaging {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
    const place = { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
    const when = spanOf(atMoment("begin"), atMoment("end"));
    return {
      ...TRIAL_SETTING, id: held ? "release" : "fall", end: atMoment("end"),
      bodies: [placeBody("stone", rig, { place }), placeBody("pin", pin, { place }, true)],
      statements: [
        momentAt("begin", 0), momentAt("cut", 0.5), momentAt("end", 1),
        {
          type: "group", id: "first", until: atMoment("cut"),
          statements: [held
            ? { type: "relation", id: "held", during: when, a: onBody("pin"), b: onBody("stone"), meet: "frames" }
            : {
                type: "influence", id: "push", when,
                law: { type: "field", on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 0.1, y: 0, z: 0 } },
              }],
        },
      ],
    };
  }

  test("a cut clips a nested hold without losing named clocks or emitting the cancelled contact", () => {
    const base = falling(true);
    const run = (cut: boolean) => playInLegs({
      ...base,
      statements: [
        ...base.statements.slice(0, 3),
        {
          type: "group", id: "outer", ...(cut && { until: atMoment("cut") }),
          statements: [{
            type: "group", id: "inner", statements: [
              momentAt("arrival", 0.75), momentAt("finish", 1),
              {
                type: "relation", id: "held", during: spanOf(atMoment("begin"), atMoment("arrival")),
                a: onBody("pin"), b: onBody("stone"), meet: "frames",
              },
              {
                type: "relation", id: "later", during: spanOf(atMoment("arrival"), atMoment("finish")),
                a: onBody("pin"), b: onBody("stone"), meet: "frames",
              },
            ],
          }],
        },
      ],
    }).motion;
    const whole = run(false);
    const cut = run(true);
    assert.deepEqual(cut.interval, { start: 0, end: 1 });
    assert.deepEqual(cut.instants, whole.instants);
    assert.deepEqual(cut.instants.filter(({ statement }) => statement.path[0] === "outer"), [
      { statement: { path: ["outer", "inner", "arrival"], passes: [] }, second: 0.75 },
      { statement: { path: ["outer", "inner", "finish"], passes: [] }, second: 1 },
    ]);
    const holds = (motion: typeof cut) => motion.relations.map(({ statement, interval }) =>
      [statement.path.join("/"), interval.start, interval.end]);
    assert.deepEqual(holds(whole), [["outer/inner/held", 0, 0.75], ["outer/inner/later", 0.75, 1]]);
    assert.deepEqual(holds(cut), [["outer/inner/held", 0, 0.5]]);
    assert.ok(cut.events.every(({ relation, second }) => relation === -1 || (relation === 0 && second <= 0.5)));
    const childEvents = (motion: typeof cut) => motion.events
      .filter(({ kind, statement }) => kind === "instant" && statement.path[0] === "outer")
      .map(({ second }) => second);
    assert.deepEqual(childEvents(whole), [0.75, 1]);
    assert.deepEqual(childEvents(cut), []);
  });

  test("an undecided event keeps its own null clock and lends none to an action waiting on it", () => {
    withTimed(stage([comes("unreached", 8), goes("waiting", "box", atMoment("unreached"), 3)]), ({
      staging, schedule,
    }) => {
      const { instants } = new InstantList(staging, schedule, { start: 0, end: 4 });
      assert.deepEqual(instants.filter(({ second }) => second === null), [
        { statement: { path: ["unreached"], passes: [] }, second: null },
      ]);
    });
  });

  test("what it could meet begins anew only when it is pushed", (): void => {
    const base = falling(true);
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const whole = spanOf(atMoment("begin"), atMoment("end"));
    // The stone floats until the cut. Then it falls onto the stand, or beside it.
    const legsOf = (x: number): Played["legs"] => {
      const place = { position: { x, y: 4.7, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
      const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
      return playInLegs({
        ...base,
        bodies: [
          placeBody("stone", rig, { place: { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
          placeBody("pin", pin, { place }, true), placeBody("stand", rig, { place }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("cut", 0.5), momentAt("end", 1),
          {
            type: "group", id: "first", until: atMoment("cut"),
            statements: [{
              type: "influence", id: "floats", when: whole,
              law: { type: "field", on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 0, y: 9.80665, z: 0 } },
            }],
          },
          { type: "relation", id: "holds", during: whole, a: onBody("pin"), b: onBody("stand"), meet: "frames" },
          { type: "meeting", id: "lands", during: whole, a: { bodies: ["stand"] }, b: { bodies: ["stone"] }, law: { type: "solid", rebound: 0, friction: 0.5 } },
        ],
      }).legs.slice(1);
    };
    assert.deepEqual(legsOf(3), [{ second: 0.5, bodies: ["stone"] }]);
    assert.deepEqual(legsOf(0), [{ second: 0.5, bodies: ["stone"] }, { second: 0.5, bodies: ["stone", "stand"] }]);
  });

  test("a box that sticks on landing resumes there and a walker beside it is played once", (): void => {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
    const drive = createDrive([]);
    const whole = spanOf(atMoment("begin"), atMoment("end"));
    // The box starts `0.1` m above the stand, or so far above it that it has not arrived by the end.
    const play = (type: "stick" | "solid" | null, gap: number = 0.1) => {
      const place = { position: { x: 3, y: 4.8 - gap, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
      return playInLegs({
        ...drive,
        bodies: [
          drive.bodies[0]!,
          placeBody("stone", rig, { place: { position: { x: 3, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
          placeBody("pin", pin, { place }, true), placeBody("stand", rig, { place }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("end", 4), drive.statements[3]!,
          { type: "relation", id: "holds", during: whole, a: onBody("pin"), b: onBody("stand"), meet: "frames" },
          ...(type === null ? [] : [{
            type: "meeting" as const, id: "lands", during: whole, a: { bodies: ["stand"] }, b: { bodies: ["stone"] },
            law: type === "stick" ? { type } : { type, rebound: 0, friction: 0.5 },
          }]),
        ],
      });
    };
    const stuck = play("stick");
    const impact = Math.sqrt(0.2 / 9.80665);
    assert.equal(stuck.legs.length, 2);
    near(stuck.legs[1]!.second, impact, 0.005, "the second of the impact");
    assert.ok(stuck.legs[1]!.bodies.includes("stone"));
    assert.ok(!stuck.legs[1]!.bodies.includes("cart"));
    assert.ok(stuck.motion.relations.some(({ interval }) => Math.abs(interval.start - impact) < 0.005));
    const others = [play("solid"), play(null), play("stick", 100)];
    for (const other of others) {
      assert.equal(other.legs.length, 1);
      assert.deepEqual(entriesOf(other, "cart"), entriesOf(stuck, "cart"));
    }
    // The impact event is published with its point and normal, the generated relation starts there,
    // and the contact is carried into the next leg.
    const events = stuck.motion.events.filter((event) => event.kind === "impact");
    assert.ok(events.some((event) => Math.abs(event.second - impact) < 0.01 && event.point !== null && event.normal !== null));
    const generated = stuck.motion.relations.filter((one) => Math.abs(one.interval.start - impact) < 0.01);
    assert.equal(generated.length, 1);
    near(generated[0]!.interval.end, 4, 1e-3, "the relation lasts to the end");
    const carried = stuck.timed.touches ?? [];
    assert.ok(carried.some((one) => Math.abs(one.second - impact) < 0.01), "the contact is carried into the next leg");
    // Both sides of the impact knot: the stone falls before it and sticks still after it.
    const pieces = stuck.played.movement.pieces;
    const stone = stuck.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    const impactSecond = stuck.legs[1]!.second;
    assertHasKnots(pieces, stone, [impactSecond]);
    assertKnotSides({
      pieces, staging: stuck.timed.staging, passes: stuck.timed.passes, body: stone,
      seconds: [0.05, impactSecond, 1, 2], allowRateJumpAt: [impactSecond],
    });
    const before = readBodySide({ pieces, staging: stuck.timed.staging, passes: stuck.timed.passes, body: stone, second: impactSecond, side: "left" });
    const after = readBodySide({ pieces, staging: stuck.timed.staging, passes: stuck.timed.passes, body: stone, second: impactSecond, side: "right" });
    assert.ok(before.place !== null && after.place !== null);
    assert.ok(before.place.rates[1]! < -0.5, "the stone falls before the impact");
    near(after.place.rates[1]!, 0, TRIAL_SETTING.tolerance.distance / TRIAL_SETTING.tolerance.time, "the stone rests after the impact");
    near(before.position[1]!, after.position[1]!, TRIAL_SETTING.tolerance.distance, "the value goes over the impact");
    assert.deepEqual(stuck.findings, []);
    assert.deepEqual(stuck.played.checked.violations, []);
  });

  test("a stone that sticks to a stand on a moving cart is carried with the cart and counted", (): void => {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const drive = createDrive([]);
    const whole = spanOf(atMoment("begin"), atMoment("end"));
    const staging: IAutoMovieStaging = {
      ...drive, id: "carried-stick",
      bodies: [
        drive.bodies[0]!,
        placeBody("stand", rig, { place: { position: { x: 0, y: 0.2, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        placeBody("stone", rig, { place: { position: { x: 0, y: 0.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
        drive.statements[3]!,
        { type: "relation", id: "carries", during: whole, a: offsetFrom(onBody("cart", "top"), { x: 0, y: 0.1, z: 0 }), b: onBody("stand"), meet: "frames" },
        { type: "meeting", id: "lands", during: whole, a: { bodies: ["stand"] }, b: { bodies: ["stone"] }, law: { type: "stick" } },
      ],
    };
    const counted = playCounted(staging);
    const played = counted.value;
    const impact = Math.sqrt(0.2 / 9.80665);
    assert.equal(counted.legs.length, 2);
    near(counted.legs[1]!.second, impact, 0.005, "the impact second");
    assert.ok(counted.legs[1]!.bodies.includes("stone"));
    const events = played.motion.events.filter((event) => event.kind === "impact");
    const hit = events.find((event) => Math.abs(event.second - impact) < 0.01);
    assert.ok(hit !== undefined, "the impact event is published");
    assert.ok(hit!.point !== null && hit!.normal !== null);
    const relation = played.motion.relations.find((one) => Math.abs(one.interval.start - impact) < 0.01);
    assert.ok(relation !== undefined);
    near(relation!.interval.start, impact, 0.01, "the relation begins at impact");
    const pieces = played.played.movement.pieces;
    const stone = played.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    const stand = played.timed.staging.bodies.findIndex(({ id }) => id === "stand");
    assertKnotSides({
      pieces, staging: played.timed.staging, passes: played.timed.passes, body: stone,
      seconds: [0.05, impact, 1, 2], allowRateJumpAt: [counted.legs[1]!.second],
    });
    const zAt = (body: number, second: number, side: "left" | "right"): number =>
      readBodySide({ pieces, staging: played.timed.staging, passes: played.timed.passes, body, second, side }).position[2]!;
    near(zAt(stand, 3, "left"), zAt(stone, 3, "left"), TRIAL_SETTING.tolerance.distance, "the stone sticks to the stand");
    assert.ok(zAt(stand, 3, "left") > zAt(stand, 0.05, "left") + 0.1, "the stand is carried by the cart");
    assert.deepEqual(played.findings, []);
    const first = counted.counter.leg(-Infinity);
    assert.ok((first.total.get("cart") ?? 0) > 0);
    for (const [second, work] of counted.counter.legs()) if (second > 0) assert.equal(work.total.get("cart") ?? 0, 0);
  });

  test("an edit before impact continues or moves the impact and matches a fresh compile", (): void => {
    const base = stickStage();
    const first = playCounted(base);
    const impact = Math.sqrt(0.2 / 9.80665);
    const check = (editedStaging: IAutoMovieStaging, expectedImpact: number): void => {
      const edited = playCounted(editedStaging, first.value.legs);
      const fresh = playCounted(editedStaging);
      assert.deepEqual(edited.value.motion, fresh.value.motion);
      assert.deepEqual(edited.value.findings, fresh.value.findings);
      assert.deepEqual(edited.value.played.checked.violations, fresh.value.played.checked.violations);
      assert.deepEqual(edited.value.played.checked.untested, fresh.value.played.checked.untested);
      assert.ok(edited.legs.length >= 2);
      const impactLeg = edited.legs.at(-1)!;
      near(impactLeg.second, expectedImpact, 0.005, "the edited impact second");
      assert.ok(impactLeg.bodies.includes("stone"));
      const touches = edited.value.timed.touches ?? [];
      assert.ok(touches.some((one) => Math.abs(one.second - expectedImpact) < 0.01), "the edited contact is carried");
      const stone = edited.value.timed.staging.bodies.findIndex(({ id }) => id === "stone");
      assertKnotSides({
        pieces: edited.value.played.movement.pieces, staging: edited.value.timed.staging,
        passes: edited.value.timed.passes, body: stone, seconds: [0.05, expectedImpact, 1],
        allowRateJumpAt: [edited.legs[1]!.second],
      });
      const freshFirst = fresh.counter.leg(-Infinity);
      const editedFirst = edited.counter.leg(-Infinity);
      assert.ok((freshFirst.total.get("cart") ?? 0) > 0);
      assert.equal(editedFirst.total.get("cart") ?? 0, freshFirst.total.get("cart") ?? 0);
      for (const [second, work] of fresh.counter.legs())
        if (second > 0) assert.equal(work.total.get("cart") ?? 0, 0);
    };
    // An unrelated edit of the cart's path keeps the impact second.
    check(stickStage({ pathLength: 3 }), impact);
    // An edit of the drop height moves the impact second.
    const moved = Math.sqrt(0.4 / 9.80665);
    const edited = playCounted(stickStage({ gap: 0.2 }), first.value.legs);
    const fresh = playCounted(stickStage({ gap: 0.2 }));
    assert.deepEqual(edited.value.motion, fresh.value.motion);
    assert.deepEqual(edited.value.findings, fresh.value.findings);
    assert.deepEqual(edited.value.played.checked.violations, fresh.value.played.checked.violations);
    assert.deepEqual(edited.value.played.checked.untested, fresh.value.played.checked.untested);
    assert.ok(edited.legs.length >= 2);
    const impactLeg = edited.legs.at(-1)!;
    near(impactLeg.second, moved, 0.005, "the moved impact second");
    assert.ok(impactLeg.bodies.includes("stone"));
    assert.ok((fresh.counter.leg(-Infinity).total.get("cart") ?? 0) > 0);
    for (const [second, work] of edited.counter.legs())
      if (second > 0) assert.equal(work.total.get("cart") ?? 0, 0);
    assert.ok((edited.value.timed.touches ?? []).some((one) => Math.abs(one.second - moved) < 0.01));
    const stone = edited.value.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    assertKnotSides({
      pieces: edited.value.played.movement.pieces, staging: edited.value.timed.staging,
      passes: edited.value.timed.passes, body: stone, seconds: [0.05, moved, 1],
      allowRateJumpAt: [edited.legs[1]!.second],
    });
    // Restoring the original staging from the edited legs matches the original compile.
    const restored = playCounted(base, edited.value.legs);
    assert.deepEqual(restored.value.motion, first.value.motion);
    assert.deepEqual(restored.value.findings, first.value.findings);
    assert.deepEqual(restored.value.played.checked.violations, first.value.played.checked.violations);
    assert.deepEqual(restored.value.played.checked.untested, first.value.played.checked.untested);
  });

  test("removing the meeting or ending it after impact changes the stuck continuation", (): void => {
    const base = stickStage();
    const first = playCounted(base);
    const impact = Math.sqrt(0.2 / 9.80665);
    // Removing the meeting: no second leg, no relation, and the stone keeps falling.
    const removedStaging = stickStage({ meeting: false });
    const removed = playCounted(removedStaging, first.value.legs);
    const freshRemoved = playCounted(removedStaging);
    assert.deepEqual(removed.value.motion, freshRemoved.value.motion);
    assert.deepEqual(removed.value.findings, freshRemoved.value.findings);
    assert.deepEqual(removed.value.played.checked.violations, freshRemoved.value.played.checked.violations);
    assert.deepEqual(removed.value.played.checked.untested, freshRemoved.value.played.checked.untested);
    assert.equal(freshRemoved.legs.length, 1);
    assert.ok(removed.legs.every((one) => !(one.second > 0)));
    assert.ok(!removed.value.motion.relations.some((one) => Math.abs(one.interval.start - impact) < 0.01));
    assert.equal((removed.value.timed.touches ?? []).length, 0);
    const removedStone = removed.value.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    const yAt = (value: IPlayedLegs, body: number, second: number): number =>
      readBodySide({
        pieces: value.played.movement.pieces, staging: value.timed.staging, passes: value.timed.passes,
        body, second, side: "left",
      }).position[1]!;
    assert.ok(yAt(removed.value, removedStone, 2) < yAt(removed.value, removedStone, 1));
    // An authored meeting end lets the stone go after that second.
    const endedStaging = stickStage({ meetingEnd: 1 });
    const ended = playCounted(endedStaging);
    const endedImpact = ended.value.motion.events.find((event) => event.kind === "impact")?.second;
    assert.ok(endedImpact !== undefined);
    assert.equal(ended.legs.length, 2);
    near(ended.legs[1]!.second, endedImpact, 0.005, "the impact second");
    const generated = ended.value.motion.relations.filter((one) => Math.abs(one.interval.start - endedImpact) < 0.01);
    assert.equal(generated.length, 1);
    near(generated[0]!.interval.end, 1, 0.01, "the generated relation ends with the meeting");
    const endedStone = ended.value.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    assert.ok(yAt(ended.value, endedStone, 2) < yAt(ended.value, endedStone, 1), "the stone moves on after the relation ends");
    const touch = (ended.value.timed.touches ?? []).find((one) => Math.abs(one.second - endedImpact) < 0.01);
    assert.ok(touch !== undefined && touch.relation >= 0);
    near(generated[0]!.interval.end, 1, 0.01, "the carried contact ends with the meeting");
  });

  test("an earlier cut before impact keeps the impact, leg end and carried contact", (): void => {
    const base = stickStage();
    const plain = playCounted(base);
    const impact = Math.sqrt(0.2 / 9.80665);
    const early = playCounted(stickStage({ earlyDecision: true }));
    assert.equal(early.legs.length, 3);
    near(early.legs[1]!.second, 0.05, 0.005, "the earlier decision");
    near(early.legs[2]!.second, impact, 0.005, "the impact after the earlier decision");
    assert.ok(early.legs[2]!.bodies.includes("stone"));
    const touches = early.value.timed.touches ?? [];
    assert.equal(touches.length, 1);
    near(touches[0]!.second, impact, 0.01, "the carried contact is not stale");
    const generated = early.value.motion.relations.filter((one) => Math.abs(one.interval.start - impact) < 0.01);
    assert.equal(generated.length, 1);
    const stone = early.value.timed.staging.bodies.findIndex(({ id }) => id === "stone");
    assertKnotSides({
      pieces: early.value.played.movement.pieces, staging: early.value.timed.staging,
      passes: early.value.timed.passes, body: stone, seconds: [0.02, 0.05, impact, 1],
      allowRateJumpAt: [early.legs[2]!.second],
    });
    assert.deepEqual(early.value.findings, plain.value.findings);
    assert.ok((plain.counter.leg(-Infinity).total.get("cart") ?? 0) > 0);
  });

  test("a cut reports only the chosen intervals at the declared body, once and in order", (): void => {
    const base = falling(false);
    const staging: IAutoMovieStaging = {
      ...base,
      bodies: [{ id: "absent", rig: { type: "reference", target: "rig", id: "absent" } }, ...base.bodies],
    };
    const calls: string[] = [];
    const services: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const passes: AutoMovieKinematicsStepPlaying.IPasses = {
      ...services,
      simulateLoose: (unit, props) => {
        const played = services.simulateLoose(unit, props);
        assert.ok(played.success);
        const { start, end } = props.interval;
        const reason = `Played ${start} to ${end}`;
        calls.push(reason);
        const error = AutoMovieKinematicsFindingPlacing.write({
          kind: "undecided", segments: [], value: 1, expected: "One answer", reason, fix: "Resolve it.",
        });
        return {
          success: false, value: played.value, errors: [error, { ...error, value: 2 }, { ...error }],
          warnings: [{ ...error, kind: "missing", severity: "warning" }],
        };
      },
    };
    const compiled = compileStagingMotion({
      passes, staging, continues: null,
      rig: () => ({
        success: false, value: null,
        errors: [AutoMovieKinematicsFindingPlacing.write({
          kind: "reference", segments: [], value: "absent", reason: "Missing rig", expected: "A rig", fix: "Supply it.",
        })],
      }),
    });
    assert.ok(!compiled.success && compiled.value !== null);
    const { motion } = compiled.value;
    const { report, findings: told } = reportPlayed(passes, compiled.value);
    const findings = [...AutoMovieKinematicsFindingPlacing.read(compiled), ...told];
    assert.deepEqual(calls, ["Played 0 to 1", "Played 0 to 0.5", "Played 0.5 to 1"]);
    assert.deepEqual(
      findings.filter(({ kind }) => kind === "reference").map(({ segments, reason }) => [segments, reason]),
      [
        [["bodies", 0, "rig"], "Missing rig"],
        [["bodies", 0, "rig"], 'The rig of "absent" was refused or not given. "absent" is left out.'],
      ],
    );
    assert.deepEqual(
      findings.filter(({ kind }) => kind !== "reference")
        .map(({ kind, severity, segments, reason, value }) => [kind, severity, segments, reason, value]),
      [
        ["missing", "error", ["bodies", 0, "start"], 'Nothing places "absent".', "absent"],
        ...calls.slice(1).flatMap((reason) => [1, 2].map((value) => ["undecided", "error", ["bodies", 1], reason, value])),
        ...calls.slice(1).map((reason) => ["missing", "warning", ["bodies", 1], reason, 1]),
      ],
    );
    assert.equal(report.motion, motion.digest);
    assert.deepEqual(motion.interval, { start: 0, end: 1 });
  });
});

describe("A staging that is played from one decision to the next", (): void => {
  test("independent wanted edit lends only solve candidates after a declaration tail changes", () => {
    const first = stage([goes("first", "box", atMoment("end"), 1.3)]);
    const second = { ...first, statements: [...first.statements, goes("second", "other", atMoment("end"), -1.4)] };
    const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const run = (
      staging: IAutoMovieStaging,
      edition: readonly IEditionLeg[],
      mode: "none" | "all" | "components" | "instants" | "prefix",
    ) => {
      const opened = AutoMovieKinematicsStagingOpening.read({ passes, staging, rig: () => assert.fail("Every rig is inline.") });
      assert.ok(opened.success);
      let plays = 0;
      const given = playLegs({
        passes, edition,
        read: () => ({ success: true, value: opened.value }),
        play: (asked, seen) => {
          ++plays;
          if (mode === "none") assert.deepEqual(seen, []);
          else {
            const earlier = edition[0]!.looks;
            assert.ok(earlier.length > 0);
            if (mode === "all") assert.equal(seen, earlier);
            else {
              assert.equal(seen.length, earlier.length);
              assert.ok(earlier.some(({ looks }) => looks.size > 0));
              for (const [index, { looks, solved }] of seen.entries()) {
                if (mode === "instants") assert.equal(looks, earlier[index]!.looks);
                else assert.equal(looks.size, 0);
                assert.equal(solved.componentsOnly, mode === "prefix" ? undefined : true);
                assert.equal(solved.targets, earlier[index]!.solved.targets);
                assert.equal(solved.spans, earlier[index]!.solved.spans);
                assert.deepEqual(solved.folds, []);
                assert.equal(solved.worlds, undefined);
              }
            }
          }
          return playLeg(asked, seen);
        },
        write: (timed, movement, loose) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: staging.id, loose }),
        draft: (timed, movement, loose) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: null, loose }),
      });
      assert.ok(given.success);
      assert.equal(plays, 1);
      return given.value;
    };
    const cold = (staging: IAutoMovieStaging) => run(staging, [], "none");
    const old = cold(first);
    const inserted = {
      ...first, statements: [momentAt("extra", 0.1), ...first.statements],
    };
    const shifted = run(inserted, old.legs, "instants");
    const independent = cold(inserted);
    assert.deepEqual(shifted.motion, independent.motion);
    assert.deepEqual(shifted.findings, independent.findings);
    assert.deepEqual(shifted.played.checked.violations, independent.played.checked.violations);
    assert.deepEqual(shifted.played.checked.untested, independent.played.checked.untested);
    const removed = run(first, shifted.legs, "instants");
    assert.deepEqual(removed.motion, old.motion);
    assert.deepEqual(removed.findings, old.findings);
    assert.deepEqual(removed.played.checked.violations, old.played.checked.violations);
    assert.deepEqual(removed.played.checked.untested, old.played.checked.untested);
    const added = run(second, old.legs, "components");
    const fresh = cold(second);
    assert.deepEqual(added.motion, fresh.motion);
    assert.deepEqual(added.findings, fresh.findings);
    assert.deepEqual(added.played.checked.violations, fresh.played.checked.violations);
    assert.deepEqual(added.played.checked.untested, fresh.played.checked.untested);
    const undone = run(first, added.legs, "components");
    assert.deepEqual(undone.motion, old.motion);
    assert.deepEqual(undone.findings, old.findings);
    assert.deepEqual(undone.played.checked.violations, old.played.checked.violations);
    assert.deepEqual(undone.played.checked.untested, old.played.checked.untested);
    const earlier = stage([goes("first", "box", atMoment("half"), 1.3)]);
    const later = { ...earlier, statements: [...earlier.statements, second.statements.at(-1)!] };
    const prefix = cold(earlier);
    const extended = run(later, prefix.legs, "prefix");
    const restarted = cold(later);
    const restored = run(earlier, extended.legs, "prefix");
    for (const [actual, expected] of [[extended, restarted], [restored, prefix]] as const) {
      assert.deepEqual(actual.motion, expected.motion);
      assert.deepEqual(actual.findings, expected.findings);
      assert.deepEqual(actual.played.checked.violations, expected.played.checked.violations);
      assert.deepEqual(actual.played.checked.untested, expected.played.checked.untested);
    }
    assert.deepEqual(run(first, old.legs, "all").motion, old.motion);
    const swapped = { ...first, bodies: [...first.bodies].reverse() };
    assert.deepEqual(run(swapped, old.legs, "none").motion, cold(swapped).motion);
    const moved = { ...second, statements: [second.statements.at(-1)!, ...first.statements] };
    assert.deepEqual(run(moved, added.legs, "none").motion, cold(moved).motion);
    const movedWithInstant = { ...moved, statements: [momentAt("extra", 0.1), ...moved.statements] };
    assert.deepEqual(run(movedWithInstant, added.legs, "none").motion, cold(movedWithInstant).motion);
  });

  const plain: Played = playInLegs(stage([]));

  test("a forward draft keeps the preceding piece and leaves the full movement intact", () => {
    const { timed, played: { movement } } = plain;
    const pieces = movement.pieces.flatMap((piece) =>
      [0, 1, 2, 3].map((start) => AutoMovieKinematicsMovementJoining.cut(piece, { start, end: start + 1 })),
    );
    const result = draftWindow(timed, pieces, 3);
    assert.ok(result);
    assert.equal(result.timed.schedule.seconds[0], 2);
    assert.equal(timed.schedule.seconds[0], 0);
    assert.deepEqual(result.pieces, pieces.filter((piece) => piece.interval.start >= 2));
    const writes: number[][] = [];
    const draft = keepDraft((at, value, loose, end) => {
      writes.push([at.schedule.seconds[0]!, end ?? at.schedule.seconds[1]!, value.pieces.length]);
      return AutoMovieKinematicsMovementWriting.write(at, value, { name: null, loose, ...(end === undefined ? {} : { end }) });
    });
    const divided = { ...movement, pieces };
    const short = draft(timed, divided, [], 3.5, 3);
    assert.ok(short.success && short.value);
    assert.equal(draft(timed, divided, [], 3.5, 3), short);
    const longer = draft(timed, divided, [], 4, 3);
    const whole = draft(timed, divided, [], 4);
    assert.ok(longer.success && longer.value && whole.success && whole.value);
    assert.deepEqual(writes, [[2, 3.5, result.pieces.length], [2, 4, result.pieces.length], [0, 4, pieces.length]]);
    for (const second of [3, 3.25, 3.5, 4])
      for (const side of ["left", "right"] as const) {
        const expected = AutoMovieKinematicsMotionPlaying.state({ motion: whole.value, second, side });
        assert.ok(expected.success);
        assert.deepEqual(AutoMovieKinematicsMotionPlaying.state({ motion: longer.value, second, side }), expected);
        if (second < 3.5 || (second === 3.5 && side === "left"))
          assert.deepEqual(AutoMovieKinematicsMotionPlaying.state({ motion: short.value, second, side }), expected);
      }
    assert.equal(draftWindow(timed, pieces, 0), null);
    assert.equal(draftWindow(timed, pieces.map((piece, i) => i ? piece : { ...piece, holder: 1 }), 3), null);
    assert.equal(draftWindow(timed, movement.pieces, 3), null);
  });
  const half: readonly IAutoMovieStagingStatement[] = [comes("half way", 2)];
  const far: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 1), 3)]));
  const event: number = far.legs[1]!.second;

  test("one that decides nothing has one leg, in which every body begins", (): void => {
    assert.deepEqual(plain.legs, [{ second: -Infinity, bodies: ["cart", "box", "other"] }]);
  });

  test("an event ends the leg, and only the body that it concerns begins anew", (): void => {
    near(event, 2, 0.005, "the middle of the way");
    assert.deepEqual(far.legs.slice(1), [{ second: event, bodies: ["box"] }]);
  });

  test("what follows on the event is reached", (): void => {
    near(readX(far, "box", event + 1), 3, 1e-4, "the place of the box");
    assert.deepEqual(far.findings, []);
  });

  test("the movement before an event has the same bits whatever follows it", (): void => {
    const close: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 0.5), 1.5)]));
    assert.equal(close.legs[1]!.second, event);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(upTo(close, body, event), upTo(far, body, event));
  });

  test("a body that nothing concerns has the bits of the staging without the event", (): void => {
    for (const body of ["cart", "other"]) assert.deepEqual(entriesOf(far, body), entriesOf(plain, body));
  });

  test("events at one second end one leg, in whatever order they are written", (): void => {
    const [a, b] = [comes("a", 2), comes("b", 2)];
    const follow = [goes("one", "box", atMoment("a", 1), 2), goes("two", "other", atMoment("b", 1), -2)];
    const [first, second] = [playInLegs(stage([a, b, ...follow])), playInLegs(stage([b, a, ...follow]))];
    assert.deepEqual(first.legs, second.legs);
    assert.deepEqual(first.legs[1]!.bodies, ["box", "other"]);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(entriesOf(first, body), entriesOf(second, body));
  });

  test("ten events that each wait for the one before make eleven legs", (): void => {
    const names: readonly string[] = Array.from({ length: 10 }, (_, index) => `event ${index}`);
    const played: Played = playInLegs(stage(names.map((id, index) => comes(id, 0.35 * (index + 1), names[index - 1]))));
    assert.equal(played.legs.length, 11);
    assert.ok(played.legs.every(({ second }, index) => index === 0 || second > played.legs[index - 1]!.second));
    // Nothing follows on them, so nobody begins anew.
    assert.deepEqual(played.legs.slice(1).map(({ bodies }) => bodies), names.map(() => []));
    assert.deepEqual(played.played.movement.pieces, plain.played.movement.pieces);
  });

  test("a choice reads the original rig again when a later body repeats its name", (): void => {
    const drive = stage([{
      type: "choice", id: "chooses", at: atMoment("half"),
      groups: [{ id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] }],
    }]);
    const [cart, box, other] = drive.bodies;
    const duplicate = { ...other!, id: "cart" };
    const staging = { ...drive, bodies: [cart!, duplicate, box!, other!] };
    const readings: string[][] = [];
    const original: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const compiled = compileStagingMotion({
      staging, continues: null, rig: () => assert.fail("All rigs are inline."),
      passes: {
        ...original,
        readStaging(unit, props) {
          const result = original.readStaging(unit, props);
          assert.ok(result.value);
          readings.push(result.value.bodies.map(({ rig }) => rig.rig.id));
          return result;
        },
      },
    });
    assert.ok(!compiled.success && compiled.value !== null);
    assert.deepEqual(readings, [["cart", "box", "other"], ["cart", "box", "other"]]);
    assert.deepEqual(compiled.errors.filter(({ kind }) => kind === "duplicate").map(({ segments }) => segments),
      [["bodies", 1, "id"]]);
    assert.deepEqual(compiled.value.motion.bodies.map(({ id }) => id), ["cart", "box", "other"]);
  });

  test("a choice takes its group when its moment comes, and nothing of it happens before", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice", id: "chooses", at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const played: Played = playInLegs(stage([choice]));
    assert.deepEqual(played.legs.slice(1), [{ second: 2, bodies: ["box"] }]);
    assert.deepEqual(upTo(played, "box", 2), upTo(plain, "box", 2));
    near(readX(played, "box", 3), 2, 1e-4, "the place of the taken group");
    assert.deepEqual(entriesOf(played, "other"), entriesOf(plain, "other"));
  });

  test("calling off the keys of one joint brakes that joint alone", (): void => {
    const key = (moment: string, of: string, value: number) => ({ at: atMoment(moment), values: [{ of, axis: "turn" as const, value, rate: 0 }] });
    const turns = (of: string): IAutoMovieStagingStatement => ({
      type: "keys", id: of, body: "arm", pace: { type: "keyed" }, keys: [key("begin", of, 0), key("end", of, 40)],
    });
    const play = (cut: boolean): Played => playInLegs({
      ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [{ length: 0.45 }, { length: 0.45 }]), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("stop", 2), momentAt("end", 4), turns("joint-1"),
        { type: "group", id: "short", ...(cut && { until: atMoment("stop") }), statements: [turns("joint-2")] },
      ],
    });
    /** The value and the rate of a coordinate of the arm on one side of a second. */
    const read = (played: Played, coordinate: number, second: number, side: "left" | "right"): readonly number[] => {
      const piece = entriesOf(played, "arm").find(({ interval }) => side === "left"
        ? interval.start < second && second <= interval.end
        : interval.start <= second && second < interval.end)!;
      const curve = piece.coordinates[coordinate];
      if (!curve) return [piece.still[coordinate]!, 0];
      const [value, rate] = [new Float64Array(1), new Float64Array(1)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate, 0);
      return [value[0]!, rate[0]!];
    };
    const [whole, cut] = [play(false), play(true)];
    for (const second of [0.5, 1.5, 2, 2.5, 3.5])
      for (const side of ["left", "right"] as const)
        for (const coordinate of [0, 1]) {
          if (coordinate === 1 && (second > 2 || (second === 2 && side === "right"))) continue;
          const [value, rate] = read(whole, coordinate, second, side);
          near(read(cut, coordinate, second, side)[0]!, value!, 1e-9, `value ${coordinate} at ${second} s`);
          near(read(cut, coordinate, second, side)[1]!, rate!, 1e-9, `rate ${coordinate} at ${second} s`);
        }
    // No value or rate jumps where the leg begins, and the called off joint comes to rest short of its key.
    for (const [order, expected] of read(cut, 1, 2, "left").entries())
      near(read(cut, 1, 2, "right")[order]!, expected, 1e-9, "the join");
    const [rest, speed] = read(cut, 1, 4, "left");
    near(speed!, 0, 1e-9, "the rate at the end");
    assert.ok(rest! > read(cut, 1, 2, "left")[0]! && rest! < 40);
    // Both sides of every knot stay continuous for the called-off and the continuing joint.
    const arm = numberOf(cut, "arm");
    const pieces = cut.played.movement.pieces;
    assertHasKnots(pieces, arm, [2]);
    assertKnotSides({
      pieces, staging: cut.timed.staging, passes: cut.timed.passes, body: arm,
      seconds: [0.5, 1.5, 2, 2.5, 3.5],
    });
  });

  test("calling off one joint leaves an independent cart's steps untouched", (): void => {
    const key = (moment: string, of: string, value: number) => ({ at: atMoment(moment), values: [{ of, axis: "turn" as const, value, rate: 0 }] });
    const turns = (of: string): IAutoMovieStagingStatement => ({
      type: "keys", id: of, body: "arm", pace: { type: "keyed" }, keys: [key("begin", of, 0), key("end", of, 40)],
    });
    const drive = createDrive([]);
    const staging = (cut: boolean): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "arm-cart", end: atMoment("end"),
      bodies: [
        placeBody("arm", drawChain("arm", [{ length: 0.45 }, { length: 0.45 }]), {}, true),
        drive.bodies[0]!,
      ],
      statements: [
        momentAt("begin", 0), momentAt("stop", 2), momentAt("end", 4), turns("joint-1"),
        { type: "group", id: "short", ...(cut && { until: atMoment("stop") }), statements: [turns("joint-2")] },
        drive.statements[3]!,
      ],
    });
    const whole = playCounted(staging(false));
    const cut = playCounted(staging(true));
    // The cart keeps the bits of the uncut run and no findings change.
    assert.deepEqual(entriesIn(cut.value, "cart"), entriesIn(whole.value, "cart"));
    assert.deepEqual(cut.value.findings, whole.value.findings);
    // The cart is excluded from the leg that the call-off opens.
    assert.equal(cut.legs.length, 2);
    assert.deepEqual(cut.legs[1]!.bodies, ["arm"]);
    // The independent cart completes required steps in the first leg and none after the cut.
    const first = cut.counter.leg(-Infinity);
    const required = first.required.get("cart")?.size ?? 0;
    const completed = first.total.get("cart") ?? 0;
    assert.ok(required > 0, "the cart has required steps in the first leg");
    assert.ok(completed > 0, "the cart completes steps in the first leg");
    assert.ok(completed <= required, `${completed} cart completions exceed ${required} required steps`);
    const later = [...cut.counter.legs().entries()].filter(([second]) => second > 0);
    assert.ok(later.length > 0);
    for (const [, work] of later)
      assert.equal(work.total.get("cart") ?? 0, 0, "no cart step completes after the unrelated cut");
    // A cold reconstruction of the same work completes cart steps, the positive control.
    const cold = playCounted(staging(true));
    assert.ok((cold.counter.leg(-Infinity).total.get("cart") ?? 0) > 0);
  });

  test("what an event calls off is played up to it as if it were not called off", (): void => {
    const statements = (until: string | null): readonly IAutoMovieStagingStatement[] => [
      ...half,
      {
        type: "group", id: "called", statements: [goes("reaches", "box", atMoment("end"), 3)],
        ...(until === null ? {} : { until: atMoment(until) }),
      },
    ];
    const [whole, cut] = [playInLegs(stage(statements(null))), playInLegs(stage(statements("half way")))];
    assert.deepEqual(upTo(cut, "box", event), upTo(whole, "box", event));
    assert.deepEqual(cut.legs[1]!.bodies, ["box"]);
  });

  test("preparePlannedHorizon scans static choices/cycles/durations once per leg while playLegs still re-evaluates dynamic events per step (Rank #5)", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice",
      id: "chooses",
      at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const opened = AutoMovieKinematicsStagingOpening.read({
      passes,
      staging: stage([choice]),
      rig: () => { throw new Error("inline rigs only"); },
    });
    assert.ok(opened.success);
    const baseStaging = opened.value.staging;

    // Wrap static collections with counting getters to prove `preparePlannedHorizon` reads them ONCE
    // across repeated per-step `read()` calls while a plan that is made anew answers the same.
    let choiceReads: number = 0;
    let cycleReads: number = 0;
    let durationReads: number = 0;
    const instrumented = Object.create(baseStaging) as typeof baseStaging;
    Object.defineProperties(instrumented, {
      choices: { enumerable: true, get() { ++choiceReads; return baseStaging.choices; } },
      cycles: { enumerable: true, get() { ++cycleReads; return baseStaging.cycles; } },
      durations: { enumerable: true, get() { ++durationReads; return baseStaging.durations; } },
    });
    const leg: AutoMovieKinematicsStepPlaying.ILeg = {
      second: -Infinity,
      by: null,
      decided: [],
      passed: new Map(),
      curved: new Map(),
      locks: [],
    };
    const plan = preparePlannedHorizon({ staging: instrumented, leg, horizon: 10 });
    assert.equal(choiceReads, 1);
    assert.equal(cycleReads, 1);
    assert.equal(durationReads, 1);

    const seconds = Float64Array.from(baseStaging.moments, (_, i) => (i === 1 ? 4 : i));
    const timed = {
      staging: baseStaging,
      schedule: { seconds, phases: [] },
    } as unknown as Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;

    for (let step: number = 0; step < 10; ++step) {
      const got = plan.read({ timed, cut: null });
      const expected = preparePlannedHorizon({ staging: baseStaging, leg, horizon: 10 }).read({ timed, cut: null });
      assert.deepEqual(got, expected);
      assert.equal(got.hasDynamic, false);
    }
    // Zero additional scans of static collections during all 10 per-step reads!
    assert.equal(choiceReads, 1);
    assert.equal(cycleReads, 1);
    assert.equal(durationReads, 1);

    // A choice or a clock event needs no draft to find its second.
    // A measured event drafts each state at most once.
    for (const [label, stmts, expectDrafts] of [
      ["static-choice", [choice], false],
      ["clock-event", [{
        type: "instant", id: "byClock", at: { type: "event", that: { type: "after", moment: atMoment("half") } },
      }], false],
      ["dynamic-event", [...half, goes("reaches", "box", atMoment("half way", 1), 3)], true],
    ] as const) {
      const currentStage = stage(stmts);
      const declared = AutoMovieKinematicsStagingOpening.read({
        passes,
        staging: currentStage,
        rig: () => { throw new Error("inline rigs only"); },
      });
      assert.ok(declared.success);
      const rigs = Object.fromEntries(declared.value.staging.bodies.map(({ id, rig }) => [id, rig]));
      const readLeg = (
        decided: readonly IAutoMovieResolvedDecision[],
      ): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
        if (decided.length === 0) return { success: true, value: declared.value };
        const again = passes.readStaging(`${label}/${decided.length}`, { staging: currentStage, rigs, decided });
        assert.ok(again.success);
        const foundReads = passes.findReads(`${label}/${decided.length}`, { staging: again.value });
        assert.ok(foundReads.success);
        return { success: true, value: { staging: again.value, reads: foundReads.value } };
      };
      let inEnds: boolean = false;
      let endsDrafts: number = 0;
      let extraEndsCalls: number = 0;
      let searches: number = 0;
      let checkedChanges: boolean = false;
      let probingChanges: boolean = false;
      const legResult = playLegs({
        passes: {
          ...passes,
          debit(resource) {
            if (inEnds && resource === "operations") ++searches;
          },
        },
        read: readLeg,
        edition: [],
        play: (asked) =>
          playLeg({
            ...asked,
            ends: (state) => {
              inEnds = true;
              try {
                const before: number = searches;
                const first = asked.ends(state);
                const after: number = searches;
                const second = asked.ends(state);
                const third = asked.ends(state);
                assert.equal(searches, after, "two exact repeats need no new decision search");
                if (expectDrafts && !checkedChanges && after > before) {
                  checkedChanges = true;
                  probingChanges = true;
                  assert.equal(after, before + 1);
                  const finished: Float64Array = new Float64Array(state.timed.staging.bodies.length).fill(-1);
                  const early: number = asked.ends(state, finished);
                  assert.equal(asked.ends(state, finished.slice()), early);
                  assert.equal(searches, after + 1);
                  finished.fill(Infinity);
                  const late: number = asked.ends(state, finished);
                  assert.equal(asked.ends(state, finished), late);
                  assert.equal(searches, after + 2);
                  // Rebuilding ordered data without changing any value preserves the decision.
                  for (const copy of [
                    { ...state, movement: { ...state.movement, pieces: state.movement.pieces.slice() } },
                    { ...state, timed: { ...state.timed, schedule: { ...state.timed.schedule } } },
                    { ...state, timed: { ...state.timed, tracks: state.timed.tracks.slice() } },
                    {
                      ...state, movement: { ...state.movement, pieces: structuredClone(state.movement.pieces) },
                      timed: { ...state.timed, schedule: structuredClone(state.timed.schedule), tracks: structuredClone(state.timed.tracks) },
                    },
                  ]) {
                    assert.equal(asked.ends(copy, finished), late);
                    assert.equal(asked.ends(copy, finished), late);
                    assert.equal(searches, after + 2);
                  }
                  const schedule = structuredClone(state.timed.schedule);
                  schedule.seconds[0] = Object.is(schedule.seconds[0], 0) ? -0 : 0;
                  const pieces = structuredClone(state.movement.pieces);
                  const origin = pieces.find(({ place }) => place !== null)?.place;
                  assert.ok(origin);
                  origin.coefficients[0] = origin.coefficients[0]! + 0.25;
                  for (const changed of [
                    { ...state, movement: { ...state.movement, pieces } },
                    { ...state, timed: { ...state.timed, schedule } },
                    { ...state, timed: { ...state.timed, passes: { ...state.timed.passes } } },
                  ]) {
                    const count: number = searches;
                    const renewed: number = asked.ends(changed, finished);
                    assert.equal(asked.ends(changed, finished), renewed);
                    assert.equal(searches, count + 1);
                    assert.equal(asked.ends(state, finished), late);
                    assert.equal(searches, count + 2);
                  }
                  assert.equal(asked.ends(state), first);
                  probingChanges = false;
                }
                ++extraEndsCalls;
                assert.equal(second, first, `${label} repeated ends mismatch`);
                assert.equal(third, first, `${label} repeated ends mismatch`);
                return first;
              } finally {
                inEnds = false;
              }
            },
          }),
        write: (t, m, l, end) =>
          AutoMovieKinematicsMovementWriting.write(t, m, { name: currentStage.id, loose: l, ...(end === undefined ? {} : { end }) }),
        draft: (t, m, l, end) => {
          if (inEnds && !probingChanges) ++endsDrafts;
          return AutoMovieKinematicsMovementWriting.write(t, m, { name: null, loose: l, ...(end === undefined ? {} : { end }) });
        },
      });
      assert.ok(legResult.success);
      assert.ok(extraEndsCalls > 0);
      if (expectDrafts) assert.ok(checkedChanges);
      if (!expectDrafts) assert.equal(endsDrafts, 0);
      else assert.ok(endsDrafts > 0 && endsDrafts <= extraEndsCalls, `${endsDrafts} drafts of ${extraEndsCalls} states`);
    }
  });

  test("retains failed draft error and distinct warning once on the selected decision leg", (): void => {
    const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
    const currentStage = stage([...half, goes("reaches", "box", atMoment("half way", 1), 3)]);
    const declared = AutoMovieKinematicsStagingOpening.read({
      passes,
      staging: currentStage,
      rig: () => { throw new Error("inline rigs only"); },
    });
    assert.ok(declared.success);
    const rigs = Object.fromEntries(declared.value.staging.bodies.map(({ id, rig }) => [id, rig]));
    const readLeg = (
      decided: readonly IAutoMovieResolvedDecision[],
    ): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
      if (decided.length === 0) return { success: true, value: declared.value };
      const again = passes.readStaging(`draft-findings/${decided.length}`, { staging: currentStage, rigs, decided });
      assert.ok(again.success);
      const foundReads = passes.findReads(`draft-findings/${decided.length}`, { staging: again.value });
      assert.ok(foundReads.success);
      return { success: true, value: { staging: again.value, reads: foundReads.value } };
    };
    const draftError = AutoMovieKinematicsFindingPlacing.write({
      kind: "undecided",
      segments: [],
      value: 2,
      expected: "Clean handoff draft",
      reason: "Handoff draft hit a recoverable issue.",
      fix: "Check draft writer.",
    });
    const draftWarning = AutoMovieKinematicsFindingPlacing.write({
      kind: "range",
      severity: "warning",
      segments: [],
      value: 2,
      expected: "Bounded handoff draft",
      reason: "Handoff draft carried an advisory warning.",
      fix: "Review handoff tolerance.",
    });
    const result = playLegs({
      passes,
      read: readLeg,
      edition: [],
      play: (asked) => playLeg(asked),
      write: (t, m, l, end) =>
        AutoMovieKinematicsMovementWriting.write(t, m, { name: currentStage.id, loose: l, ...(end === undefined ? {} : { end }) }),
      draft: (t, m, l, end) => {
        const real = AutoMovieKinematicsMovementWriting.write(t, m, { name: null, loose: l, ...(end === undefined ? {} : { end }) });
        assert.ok(real.success);
        return {
          success: false,
          value: real.value,
          errors: [draftError],
          warnings: [draftWarning],
        };
      },
    });
    assert.ok(result.success);
    const matchingErrors = result.value.findings.filter((f) => f.reason === draftError.reason);
    const matchingWarnings = result.value.findings.filter((f) => f.reason === draftWarning.reason);
    assert.equal(matchingErrors.length, 1);
    assert.equal(matchingWarnings.length, 1);
  });

  test("decides a choice on the incoming side without solving the untaken group (#8560)", (): void => {
    const movePath = (id: string, body: string, fromX: number, toX: number): IAutoMovieStagingStatement => ({
      type: "path",
      id,
      during: spanOf(atMoment("half"), atMoment("end")),
      pace: { type: "eased" },
      course: {
        type: "points",
        frame: onBody(body),
        in: TRIAL_WORLD,
        attitude: { type: "free" },
        points: [
          { place: { x: fromX, y: 0, z: 0 } },
          { place: { x: toX, y: 0, z: 0 } },
        ],
      },
    });
    const choice: IAutoMovieStagingStatement = {
      type: "choice",
      id: "chooses",
      at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [movePath("taken-path", "box", 1, 2)] },
        { id: "near", statements: [movePath("untaken-path", "other", -1, -3)] },
      ],
    };
    const laidUnits: string[] = [];
    const basePasses = bindPasses();
    const compiled = compileStagingMotion({
      staging: stage([choice]),
      continues: null,
      rig: () => assert.fail("All rigs are inline."),
      passes: {
        ...basePasses,
        layWay(unit, props) {
          laidUnits.push(unit);
          return basePasses.layWay(unit, props);
        },
      },
    });
    assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
    assert.ok(laidUnits.some((u) => u.includes("taken-path")), `chosen group path must be laid, saw ${JSON.stringify(laidUnits)}`);
    assert.equal(
      laidUnits.some((u) => u.includes("untaken-path")),
      false,
      `untaken group path must never be laid, saw ${JSON.stringify(laidUnits)}`,
    );
  });
});
