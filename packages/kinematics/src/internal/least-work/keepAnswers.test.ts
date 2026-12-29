import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { createContext } from "../motion-measuring/createContext";
import { cutBodies } from "../motion-measuring/cutBodies";
import { cutFrames } from "../motion-measuring/cutFrames";
import { hasStandingLoads } from "../motion-measuring/hasStandingLoads";
import { prepareTrack } from "../motion-measuring/prepareTrack";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { changesOfReads } from "./changesOfReads";
import { curveChanges } from "./curveChanges";
import { cutSeconds } from "./cutSeconds";
import { findChanges } from "./findChanges";
import { keepAnswers } from "./keepAnswers";
import { looseCuts } from "./looseCuts";

const interval: IAutoMovieMotionInterval = { start: 0, end: 4 };
const curve = (times: readonly number[], values: readonly number[]): IAutoMovieStagedCurve =>
  ({ kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
const piece = (body: number, one: IAutoMovieStagedCurve | null, more: Partial<IAutoMovieResolvedPieces> = {}): IAutoMovieResolvedPieces =>
  ({ body, interval, holder: -1, place: null, attitude: null, coordinates: [one, null], still: Float64Array.of(0, 5), ...more });

describe("What of an earlier look still stands", (): void => {
  const before: IAutoMovieStagedCurve = curve([0, 1, 2, 3, 4], [1, 2, 3, 4]);

  test("only the pieces that differ in a bit count as changed, however the curve is cut", (): void => {
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [1, 2, 3, 4]), interval), []);
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [1, 2 + 2 ** -51, 3, 4]), interval), [{ start: 1, end: 2 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [0, 2, 3, 5]), interval), [{ start: 0, end: 1 }, { start: 3, end: 4 }]);
    // A piece that begins with the same numbers goes the same way until one of both ends.
    assert.deepEqual(curveChanges(before, curve([0, 1, 1.5, 2, 3, 4], [1, 2, 9, 3, 4]), interval), [{ start: 1.5, end: 2 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 3, 4], [1, 2, 4]), interval), [{ start: 2, end: 3 }]);
    assert.deepEqual(curveChanges(before, null, interval), [interval]);
  });

  test("a rest that lasts longer is the same one up to its earlier end", (): void => {
    const longer: IAutoMovieMotionInterval = { start: 0, end: 6 };
    assert.deepEqual(curveChanges(curve([0, 4], [1]), curve([0, 6], [1]), longer), [{ start: 4, end: 6 }]);
    assert.deepEqual(curveChanges(curve([0, 4], [1]), curve([0, 6], [2]), longer), [longer]);
    const [was, is] = [piece(0, curve([0, 4], [1])), piece(0, curve([0, 6], [1]), { interval: longer })];
    assert.deepEqual(findChanges([was], [is], 1)[0]!.coordinates[0], [{ start: 4, end: 6 }]);
  });

  test("a change belongs to its own coordinate, and another holder or time to the whole body", (): void => {
    const changed = findChanges([piece(0, before), piece(1, before)], [piece(0, before), piece(1, curve([0, 1, 2, 3, 4], [1, 2, 0, 4]))], 2);
    assert.deepEqual(changed, [{ root: [], coordinates: [[], []] }, { root: [], coordinates: [[{ start: 2, end: 3 }], []] }]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { still: Float64Array.of(0, 6) })], 1)[0]!.coordinates, [[], [interval]]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { holder: 3 })], 1), [{ root: [interval], coordinates: [[interval], [interval]] }]);

    const reads = (body: number, coordinate: number) =>
      changesOfReads(changed, [{ body, root: true, coordinates: Int32Array.of(coordinate) }]);
    assert.deepEqual([reads(1, 0), reads(1, 1), reads(0, 0)], [[{ body: 1, intervals: [{ start: 2, end: 3 }] }], [], []]);
  });

  test("independent wanted edit compares the sign of the first coincident piece cut", () => {
    const a = piece(0, null, { interval: { start: -1, end: -0 } });
    const b = piece(1, null, { interval: { start: 0, end: 1 } });
    const time = { start: -1, end: 1 };
    assert.deepEqual(cutSeconds([], time, [a.interval.end, b.interval.start]), [-1, -0, 1]);
    assert.deepEqual(cutSeconds([], time, [b.interval.start, a.interval.end]), [-1, 0, 1]);
    assert.deepEqual(looseCuts([a, b], [b, a]), [-0]);
    assert.deepEqual(looseCuts([b, a], [a, b]), [0]);
    assert.deepEqual(looseCuts([a, b], [a, b, a]), []);
  });

  test("independent wanted edit cannot prove a coordinate unchanged without any piece for it", () => {
    const empty = findChanges([], [], 1);
    const read = { body: 0, root: false, coordinates: Int32Array.of(0) };
    assert.equal(changesOfReads(empty, [read]), null);
    assert.equal(changesOfReads(empty, [{ ...read, body: 1 }]), null);
    assert.deepEqual(changesOfReads(empty, []), []);
  });

  test("coordinates that change at the same time count as one time, and a gap keeps two apart", (): void => {
    const changed = findChanges(
      [piece(0, before, { coordinates: [before, before] })],
      [piece(0, before, { coordinates: [curve([0, 1, 2, 3, 4], [0, 2, 3, 5]), curve([0, 1, 2, 3, 4], [1, 0, 3, 4])] })],
      1,
    );
    assert.deepEqual(
      changesOfReads(changed, [{ body: 0, root: true, coordinates: Int32Array.of(0, 1) }]),
      [{ body: 0, intervals: [{ start: 0, end: 2 }, { start: 3, end: 4 }] }],
    );
  });

  test("event-only blow edits with fixed curve bytes invalidate struck readers across insert, move, duplicate, remove and undo while sparing non-blow and unrelated readers (#8098)", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "blow-events",
      end: atMoment("end"),
      bodies: [
        placeBody("a", createReachRig("a", ["x"], 1, 0), {}, true),
        placeBody("b", createReachRig("b", ["x"], 1, 0), {}, true),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    });
    const span: IAutoMovieMotionInterval = { start: 0, end: 2 };
    const fixedCurve = curve([0, 2], [0]);
    const fixedPieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
      body,
      interval: span,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [fixedCurve],
      still: Float64Array.of(0),
    }));
    const priorAnswers: AutoMovieKinematicsBaseChecking.IAnswers = {
      requirements: [
        { violations: [], untested: [], asked: { name: "jump-a", interval: span, anchors: [] } },
        { violations: [], untested: [], asked: { name: "jump-b", interval: span, anchors: [] } },
        { violations: [], untested: [], asked: { name: "rel-a", interval: span, anchors: [] } },
      ],
      supports: [],
      clearances: [],
    };
    const blow = (second: number, bodies: readonly number[]): NonNullable<AutoMovieKinematicsBaseChecking.IProps["blows"]>[number] => ({
      second,
      bodies,
    });
    const probe = (
      oldBlows: AutoMovieKinematicsBaseChecking.IProps["blows"],
      newBlows: AutoMovieKinematicsBaseChecking.IProps["blows"],
    ) => {
      const last: AutoMovieKinematicsBaseChecking.ILast = {
        staging: timed.staging,
        schedule: timed.schedule,
        pieces: fixedPieces,
        interval: span,
        masses: [],
        wanted: [],
        blows: oldBlows,
        checked: { answers: priorAnswers, violations: [], untested: [], spans: [] },
      };
      const keep = keepAnswers({
        staging: timed.staging,
        schedule: timed.schedule,
        reads: timed.reads,
        pieces: fixedPieces,
        interval: span,
        masses: [],
        wanted: [],
        blows: newBlows,
        last,
        clearances: [],
      });
      const struckA = keep("requirements", "jump-a", {
        statement: -1,
        reads: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        interval: span,
        anchors: [],
        struck: [0],
      });
      const struckB = keep("requirements", "jump-b", {
        statement: -1,
        reads: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
        interval: span,
        anchors: [],
        struck: [1],
      });
      const nonBlowA = keep("requirements", "rel-a", {
        statement: -1,
        reads: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        interval: span,
        anchors: [],
      });
      return {
        keptA: struckA.whole !== null,
        keptB: struckB.whole !== null,
        keptNonBlowA: nonBlowA.whole !== null,
      };
    };

    const empty: readonly ReturnType<typeof blow>[] = [];
    const singleAt1 = [blow(1, [0])];
    const movedTo15 = [blow(1.5, [0])];
    const duplicated = [blow(1, [0]), blow(1, [0])];

    // Insert blow on body 0 (absent -> present): invalidates struck body 0, spares body 1 & non-blow reader.
    assert.deepEqual(probe(empty, singleAt1), { keptA: false, keptB: true, keptNonBlowA: true });
    // Move blow on body 0 (1.0 -> 1.5 s): invalidates struck body 0, spares body 1 & non-blow reader.
    assert.deepEqual(probe(singleAt1, movedTo15), { keptA: false, keptB: true, keptNonBlowA: true });
    // Duplicate blow on body 0 (1 copy -> 2 copies): invalidates struck body 0, spares others.
    assert.deepEqual(probe(singleAt1, duplicated), { keptA: false, keptB: true, keptNonBlowA: true });
    // Remove one duplicate copy (2 copies -> 1 copy): invalidates struck body 0, spares others.
    assert.deepEqual(probe(duplicated, singleAt1), { keptA: false, keptB: true, keptNonBlowA: true });
    // Remove the last blow on body 0 (present -> absent): invalidates struck body 0, spares others.
    assert.deepEqual(probe(singleAt1, empty), { keptA: false, keptB: true, keptNonBlowA: true });
    // Undo back to identical blow set: all three readers reuse cached answers cleanly.
    assert.deepEqual(probe(singleAt1, [blow(1, [0])]), { keptA: true, keptB: true, keptNonBlowA: true });

    // Trace actual event consumers (hasStandingLoads, prepareTrack, cutFrames, cutBodies) with fixed curve bytes
    // across absent -> insert -> move -> duplicate -> remove-one -> remove-last -> undo (#8098).
    const blockRig = createBlockRig({ id: "blk", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const played = playStated({
      end: 2,
      bodies: [
        { id: "a", rig: blockRig, fixed: true, place: [0, 0, 0] },
        { id: "b", rig: blockRig, place: [0, 0.2, 0] },
      ],
      statements: [
        {
          type: "relation", id: "rests",
          during: spanOf(atMoment("start"), atMoment("last")),
          meet: "frames", a: { type: "body", body: "a" }, b: { type: "body", body: "b" },
        },
      ],
    });
    const frameA = { type: "fixed" as const, body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN };
    const frameB = { type: "fixed" as const, body: 1, link: 0, site: -1, transform: TRIAL_ORIGIN };
    const makeImpact = (second: number) => ({
      kind: "impact" as const,
      second,
      bodies: Int32Array.of(1),
      statement: { path: ["rests"], passes: [] },
      relation: 0,
      normal: null,
      point: null,
      impulse: { x: 0, y: 1, z: 0 },
      speed: null,
    });
    const inspectEvents = (events: typeof played.motion.events) => {
      const motion = { ...played.motion, events };
      const ctx = createContext({ staging: played.staging, schedule: played.schedule, motion }, null);
      return {
        standing: hasStandingLoads(ctx),
        trackCuts: prepareTrack(ctx, frameA, frameB, span).cuts,
        frameCuts: cutFrames(motion, frameA, frameB, span),
        bodyCuts: cutBodies(motion, [1], span),
      };
    };
    const evEmpty = inspectEvents([]);
    const evAt1 = inspectEvents([makeImpact(1)]);
    const evAt15 = inspectEvents([makeImpact(1.5)]);
    const evDup = inspectEvents([makeImpact(1), makeImpact(1)]);
    const evUndo = inspectEvents([]);
    assert.equal(evEmpty.standing, true);
    assert.equal(evEmpty.frameCuts.includes(1), false);
    assert.equal(evEmpty.bodyCuts.includes(1), false);
    assert.equal(evAt1.standing, false);
    assert.ok(evAt1.trackCuts.includes(1) && evAt1.frameCuts.includes(1) && evAt1.bodyCuts.includes(1));
    assert.equal(evAt15.standing, false);
    assert.ok(evAt15.frameCuts.includes(1.5) && !evAt15.frameCuts.includes(1));
    assert.equal(evDup.standing, false);
    assert.ok(evDup.bodyCuts.filter((s) => s === 1).length === 2);
    assert.deepEqual(evUndo, evEmpty);
  });

  test("a kept support names the new contact and preserves the preceding edition on insert and undo", () => {
    const rig = createReachRig("arm", ["x"], 0.5, 0);
    const plan = (insert: boolean) => timeStaging({
      ...TRIAL_SETTING,
      id: "contact",
      end: atMoment("end"),
      bodies: [placeBody("arm", rig)],
      statements: [
        momentAt("start", 0), momentAt("end", 2),
        ...(insert ? [momentAt("extra", 1)] : []),
        {
          type: "relation", id: "support", meet: "frames",
          during: spanOf(atMoment("start"), atMoment("end")),
          a: { type: "world" }, b: { type: "body", body: "arm" }, hold: {},
        },
      ],
    });
    const before = plan(false);
    const after = plan(true);
    const span = { start: 0, end: 2 };
    const pieces = [piece(0, null, { interval: span })];
    const asked = { name: "0/0", interval: span, anchors: [] };
    const parts = [{ ...span, missing: null, faults: [] }];
    for (const [was, now] of [[before, after], [after, before]] as const) {
      const relation = was.schedule.phases[0]!.relations[0]!;
      const current = now.schedule.phases[0]!.relations[0]!;
      assert.notEqual(relation, current);
      const contact = {
        at: {
          relation, corners: [TRIAL_ORIGIN.position], habit: null, normal: null,
          friction: null, most: null, pull: null, share: null, force: null,
        },
        moves: null,
      };
      const answer = { asked, parts, contacts: [contact], violations: [], untested: [] };
      const shared = { pieces, interval: span, masses: [], wanted: [] };
      const keep = keepAnswers({
        ...shared,
        staging: now.staging, schedule: now.schedule, reads: now.reads, clearances: [], last: null,
        beside: [{
          ...shared,
          staging: was.staging, schedule: was.schedule, before: null,
          checked: {
            violations: [], untested: [], spans: [],
            answers: { requirements: [], supports: [answer], clearances: [] },
          },
        }],
      });
      const { whole } = keep("supports", asked.name, {
        ...asked, statement: -1,
        reads: [{ body: 0, root: true, coordinates: new Int32Array() }],
      });
      assert.ok(whole);
      assert.equal(whole.parts, parts);
      assert.equal(whole.contacts?.[0]?.at.relation, current);
      assert.equal(contact.at.relation, relation);
    }
  });

  test("a changed contact on a fixed support leaves the other retained load alone", () => {
    const rig = createReachRig("arm", ["x"], 0.5, 0);
    const plan = (friction: number, fixed: boolean) => timeStaging({
      ...TRIAL_SETTING,
      id: "shared-floor",
      end: atMoment("end"),
      bodies: [placeBody("floor", rig, {}, fixed), placeBody("a", rig), placeBody("b", rig)],
      statements: [
        momentAt("start", 0), momentAt("end", 2),
        ...["a", "b"].map((body) => ({
          type: "relation", id: "hold-" + body, meet: "frames",
          during: spanOf(atMoment("start"), atMoment("end")),
          a: { type: "body", body: "floor" }, b: { type: "body", body },
          hold: {}, friction: body === "a" ? 0.6 : friction,
        } as const)),
      ],
    });
    const interval = { start: 0, end: 2 };
    const pieces = [0, 1, 2].map((body) => piece(body, null, { interval }));
    const shared = { interval, pieces, masses: [], wanted: [] };
    const check = (fixed: boolean, body: number, keptBodies: ReadonlySet<number>) => {
      const was = plan(0.7, fixed);
      const now = plan(0.8, fixed);
      const asked = { name: `0/${body}`, interval, anchors: [] };
      const answer = { asked, violations: [], untested: [] };
      const keep = keepAnswers({
        ...shared, staging: now.staging, schedule: now.schedule, reads: now.reads, clearances: [], last: null,
        beside: [{
          ...shared, staging: was.staging, schedule: was.schedule, before: null, keptBodies,
          checked: {
            violations: [], untested: [], spans: [],
            answers: { requirements: [], supports: [answer], clearances: [] },
          },
        }],
      });
      return keep("supports", asked.name, {
        ...asked, statement: -1,
        reads: [body, 0].map((one) => ({ body: one, root: true, coordinates: new Int32Array() })),
      }).whole === answer;
    };
    assert.equal(check(true, 1, new Set([0, 1])), true);
    assert.equal(check(true, 2, new Set([0, 1])), false);
    assert.equal(check(false, 1, new Set([0, 1])), false);
    assert.equal(check(true, 1, new Set()), false);
  });

  test("a shifted support compares loads and previous answers at its former phase", () => {
    const rig = createReachRig("arm", ["x"], 0.5, 0);
    const hold = (id: string, from: string, to: string) => ({
      type: "relation", id, meet: "frames",
      during: spanOf(atMoment(from), atMoment(to)),
      a: { type: "world" }, b: { type: "body", body: id }, hold: {},
    } as const);
    const plan = (extra: boolean) => timeStaging({
      ...TRIAL_SETTING,
      id: "earlier-support",
      end: atMoment("end"),
      bodies: [placeBody("a", rig), placeBody("b", rig)],
      statements: [
        momentAt("start", 0), momentAt("middle", 1), momentAt("end", 2),
        hold("a", "middle", "end"),
        ...(extra ? [momentAt("early", 0.5), hold("b", "start", "early")] : []),
      ],
    });
    const was = plan(false);
    const now = plan(true);
    const interval = { start: 1, end: 2 };
    const former = was.schedule.phases.findIndex((p) => p.interval.start === 1);
    const phase = now.schedule.phases.findIndex((p) => p.interval.start === 1);
    assert.ok(former >= 0 && phase > former);
    const asked = { name: `${former}/0`, interval, anchors: [] };
    const answer = { asked, violations: [], untested: [] };
    const answers = { requirements: [], supports: [answer], clearances: [] };
    const shared = {
      pieces: [piece(0, null), piece(1, null)], interval: { start: 0, end: 2 }, masses: [], wanted: [],
    };
    const check = (previous: boolean) => keepAnswers({
      ...shared, staging: now.staging, schedule: now.schedule, reads: now.reads, clearances: [], last: null,
      beside: [{
        ...shared, staging: was.staging, schedule: was.schedule, before: previous ? answers : null,
        checked: { violations: [], untested: [], spans: [], answers },
      }],
    })("supports", `${phase}/0`, {
      ...asked, statement: -1, reads: [{ body: 0, root: true, coordinates: new Int32Array() }],
      stands: (_look, oldPhase) => oldPhase?.(phase) === former,
    });
    assert.equal(check(false).whole?.asked?.name, `${phase}/0`);
    assert.equal(check(true).whole, null);
  });

  test("cross-edition support reuse matches bit-identical preceding support answers across distinct objects and rejects any difference", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "support-before-parity",
      end: atMoment("end"),
      bodies: [placeBody("a", createReachRig("a", ["x"], 0.5, 0))],
      statements: [momentAt("end", 2)],
    });
    const span: IAutoMovieMotionInterval = { start: 0, end: 2 };
    const pieces = [piece(0, curve([0, 2], [0]), { interval: span })];
    const asked = { name: "0/0", interval: span, anchors: [] };
    const makeSupport = (start: number): AutoMovieKinematicsBaseChecking.IAnswer => ({
      asked,
      violations: [],
      untested: [],
      parts: [{ start, end: 2, faults: [], missing: null }],
    });
    const prevSupport = makeSupport(0);
    const sameCopy = makeSupport(0);
    const signedZeroDiff = makeSupport(-0);
    const wholeSupport = makeSupport(1);
    const baseLast = {
      staging: timed.staging,
      schedule: timed.schedule,
      pieces,
      masses: [],
      wanted: [],
      interval: span,
      checked: {
        violations: [],
        untested: [],
        spans: [],
        answers: { requirements: [], supports: [sameCopy], clearances: [] },
      },
    };
    const beside = {
      ...baseLast,
      before: { requirements: [], supports: [prevSupport], clearances: [] },
      checked: {
        violations: [],
        untested: [],
        spans: [],
        answers: { requirements: [], supports: [wholeSupport], clearances: [] },
      },
    };
    const read = {
      statement: -1,
      interval: span,
      anchors: [],
      reads: [{ body: 0, root: true, coordinates: Int32Array.of(0) }],
    };
    const matched = keepAnswers({
      staging: timed.staging,
      schedule: timed.schedule,
      reads: timed.reads,
      pieces,
      masses: [],
      clearances: [],
      wanted: [],
      opened: [],
      interval: span,
      last: baseLast,
      beside: [beside],
    })("supports", "0/0", read);
    assert.equal(matched.whole, wholeSupport);

    const mismatched = keepAnswers({
      staging: timed.staging,
      schedule: timed.schedule,
      reads: timed.reads,
      pieces,
      masses: [],
      clearances: [],
      wanted: [],
      opened: [],
      interval: span,
      last: {
        ...baseLast,
        checked: {
          ...baseLast.checked,
          answers: { requirements: [], supports: [signedZeroDiff], clearances: [] },
        },
      },
      beside: [beside],
    })("supports", "0/0", read);
    assert.notEqual(mismatched.whole, wholeSupport);
  });
});
