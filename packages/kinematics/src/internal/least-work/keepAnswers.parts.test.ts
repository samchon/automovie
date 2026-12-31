import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrameDerived, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { movingTrack } from "../test/movingTrack";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { bindChecks } from "./bindChecks";
import { keepAnswers } from "./keepAnswers";

/** Length of the time in which an arm swings aside and back, seconds. */
const SWING: number = 0.1;

/**
 * Two arms 2 m apart that stand upright, each held at its tip until a second. The first one swings aside by
 * a degree from some seconds on.
 */
function look(end: number, off: number, ...swings: readonly number[]): AutoMovieKinematicsBaseChecking.IProps {
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ["first", "second"].map((id, index) =>
      placeBody(id, createReachRig(id, ["y", "y"], 0.5, 0), { place: { ...TRIAL_ORIGIN, position: { x: 2 * index, y: 0, z: 0 } } }, true)),
    statements: [
      momentAt("start", 0), momentAt("off", off), momentAt("end", end),
      ...["first", "second"].map((id, index) =>
        meetAt(`holds ${id}`, spanOf(atMoment("start"), atMoment("off")), offsetFrom(TRIAL_WORLD, { x: 2 * index, y: 0, z: 1 }), onBody(id, "tip"))),
    ],
  });
  const interval: IAutoMovieMotionInterval = { start: 0, end };
  // The knots stand where a swing can begin and end, whether there is one or not.
  const knots: readonly number[] = Array.from({ length: end }, (_, second) => [second, second + SWING]).flat().concat(end);
  const turning = (isSwinging: boolean): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.from(knots),
    coefficients: Float64Array.from(knots.slice(1).flatMap((_, index) =>
      (isSwinging && swings.includes(knots[index]!) ? [0, 4 / SWING, -4 / (SWING * SWING), 0] : [0, 0, 0, 0]))),
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
    body, interval, holder: -1, still: new Float64Array(2),
    place: standCurve("place", [2 * body, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [turning(body === 0), turning(false)],
  }));
  return { staging, schedule, reads, pieces, interval, masses: [], clearances: [], wanted: [], last: null };
}

/** Check a movement first and behind another one, and tell what was tested anew behind it. */
function recheck(before: AutoMovieKinematicsBaseChecking.IProps, now: AutoMovieKinematicsBaseChecking.IProps): IRechecked {
  const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(before));
  const cold: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(now));
  const warm: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...now, last: { ...before, checked } }));
  assert.deepEqual(warm, cold);
  const known: ReadonlySet<unknown> = new Set(checked.answers.requirements.flatMap(({ parts = [] }) => parts));
  return {
    checked, warm,
    tested: warm.answers.requirements.flatMap(({ asked, parts = [] }) =>
      parts.filter((one) => !known.has(one)).map(({ start, end }) => ({ name: asked!.name, start, end }))),
  };
}

describe("What a look behind another one tests", (): void => {
  test("a fixed played prefix keeps its checks and reports the current lifetime in both directions", () => {
    const { pieces, interval } = look(2, 2);
    const prefix = (end: number) => ({ ...look(end, 3), pieces, interval });
    for (const [from, to] of [[10, 12], [12, 10]] as const) {
      const { checked, warm, tested } = recheck(prefix(from), prefix(to));
      const limits = checked.answers.requirements.filter((one) => one.asked?.interval.end === from);
      assert.ok(limits.length > 0);
      assert.deepEqual(tested, []);
      for (const old of limits) {
        const now = warm.answers.requirements.find((one) => one.asked?.name === old.asked!.name);
        assert.equal(now!.asked!.interval.end, to);
        assert.equal(old.asked!.interval.end, from);
        assert.equal(now!.parts, old.parts);
      }
    }
  });

  test("compares the second track of a frame once for all its requirements", () => {
    const input = look(3, 3);
    const statement = input.staging.statements.findIndex(({ statement }) => statement.type === "relation");
    const one = input.staging.statements[statement]!;
    const frame: IAutoMovieResolvedFrameDerived = {
      type: "derived", rule: { type: "base", frame: onBody("first", "tip"), without: ["holds first"] },
      of: [one.frames[1]!], moment: -1, bodies: new Int32Array(), statements: new Int32Array(),
    };
    const staging = { ...input.staging, statements: input.staging.statements.map((old) =>
      old === one ? { ...old, frames: [one.frames[0]!, frame] } : old) };
    const asked = { name: "tracked", interval: input.interval, anchors: [] };
    const prior = { asked, untested: [], violations: [] };
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(input));
    const early = movingTrack(frame, { x: 1, y: 0, z: 0 }, { start: 0, end: 1 });
    const late = movingTrack(frame, { x: 2, y: 0, z: 0 }, { start: 1, end: 3 });
    const last = {
      ...input, staging, tracks: [early, late],
      checked: { ...checked, answers: { ...checked.answers, requirements: [prior] } },
    };
    for (const speed of [2, 1]) {
      let visits = 0;
      const next = movingTrack(frame, { x: speed, y: 0, z: 0 }, late.interval);
      const tracks = [early, { ...next, get frame() { ++visits; return frame; } }];
      const keep = keepAnswers({ ...input, staging, tracks, last });
      for (let i = 0; i < 32; ++i)
        assert.equal(keep("requirements", asked.name, { ...asked, statement, reads: [] }).whole, speed === 2 ? prior : null);
      assert.equal(visits, 1);
    }
  });

  test("is the time that a correction changed, however long the movement is", (): void => {
    const [short, long] = [10, 20].map((end) => {
      const { tested, warm } = recheck(look(end, 3), look(end, 3, 4));
      for (const { start, end: until } of tested) assert.ok(start < 4 + SWING && until > 4, `${start} s to ${until} s`);
      // The other arm is not asked again at all.
      for (const { name } of tested) assert.match(name, /^first\//);
      return { tested: tested.length, whole: warm.answers.requirements.flatMap(({ parts = [] }) => parts).length };
    });
    assert.ok(short!.tested > 0);
    assert.equal(long!.tested, short!.tested);
    assert.ok(long!.whole > 1.5 * short!.whole, JSON.stringify([short, long]));
  });

  test("leaves a hold alone in the seconds before a correction, with the same bits", (): void => {
    const { tested, checked, warm } = recheck(look(10, 3, 1), look(10, 3, 1, 2));
    const index: number = warm.answers.requirements.findIndex(({ violations }) => violations.some(({ statement }) => statement >= 0));
    assert.ok(index >= 0);
    const [was, is] = [checked, warm].map(({ answers }) => answers.requirements[index]!);
    // Knots within a rest cut nothing, so a hold has one part before, in and behind each swing.
    const spansOf = (parts: readonly { readonly start: number; readonly end: number }[]) => parts.map(({ start, end }) => [start, end]);
    assert.deepEqual(spansOf(was!.parts!), [[0, 1], [1, 1 + SWING], [1 + SWING, 3]]);
    assert.deepEqual(spansOf(tested.filter((one) => one.name === is!.asked!.name)), [[1 + SWING, 2], [2, 2 + SWING], [2 + SWING, 3]]);
    for (const part of [0, 1]) assert.equal(is!.parts![part], was!.parts![part]);
  });

  test("begins at the first second that changed when the times are other ones", (): void => {
    // The end moves, and so does the phase behind the hold. The hold and everything before its end stand.
    const later = recheck(look(10, 3, 1), look(12, 3, 1));
    assert.ok(later.tested.length > 0);
    for (const { start } of later.tested) assert.ok(start >= 3 - 1, `${start} s`);
    for (const [index, one] of later.warm.answers.requirements.entries())
      if (/^\d/.test(one.asked!.name)) assert.equal(one, later.checked.answers.requirements[index]);
    // A hold that ends later is another one, and the swing within it is read again.
    const longer = recheck(look(10, 3, 1), look(10, 4, 1));
    assert.ok(longer.tested.some(({ name, start }) => /^\d/.test(name) && start === 1));
  });

  test("is nothing when only the solids of the same rigs are held ready anew", (): void => {
    const plain: AutoMovieKinematicsBaseChecking.IProps = look(10, 3, 1);
    /** The same bodies, whose solids a caller gives by readers that it makes for each look. */
    const lent = (): AutoMovieKinematicsBaseChecking.IProps => ({ ...plain, staging: {
      ...plain.staging, bodies: plain.staging.bodies.map((body) => ({ ...body, lines: () => AutoMovieKinematicsSurfacePreparing.lines(body.rig), gaps: () => AutoMovieKinematicsSurfacePreparing.gaps(body.rig) })),
    } });
    for (const before of [plain, lent()]) {
      const { checked, warm } = recheck(before, lent());
      assert.ok(checked.answers.requirements.length > 0);
      for (const [index, one] of warm.answers.requirements.entries()) assert.equal(one, checked.answers.requirements[index]);
    }
  });

  test("is nothing that a look at the same place of another play has tested alike, whatever came before it", (): void => {
    const asked: AutoMovieKinematicsBaseChecking.IProps = look(10, 3, 1, 2);
    const other: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(asked));
    const lead: AutoMovieKinematicsBaseChecking.IProps = look(10, 3, 5);
    const last: AutoMovieKinematicsBaseChecking.ILast = { ...lead, checked: acceptStaged(AutoMovieKinematicsBaseChecking.check(lead)) };
    for (const before of [null, last]) {
      const warm: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...asked, last: before, beside: [{ ...asked, checked: other }] }));
      assert.ok(warm.answers.requirements.length > 0);
      for (const [index, one] of warm.answers.requirements.entries()) assert.equal(one, other.answers.requirements[index]);
      assert.deepEqual(warm, other);
    }
  });

  test("takes one part from another play and the next one from the look before it", (): void => {
    // Of a swing at 1 s and one at 2 s the other play has seen only the first one, and the look before only the second one.
    const now: AutoMovieKinematicsBaseChecking.IProps = look(10, 3, 1, 2);
    const [beside, last] = [look(10, 3, 1), look(10, 3, 2)].map((one): AutoMovieKinematicsBaseChecking.ILast => ({ ...one, checked: acceptStaged(AutoMovieKinematicsBaseChecking.check(one)) }));
    const warm: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...now, last: last!, beside: [beside!] }));
    assert.deepEqual(warm, acceptStaged(AutoMovieKinematicsBaseChecking.check(now)));
    const partsOf = ({ checked }: Pick<AutoMovieKinematicsBaseChecking.ILast, "checked">): readonly unknown[] => checked.answers.requirements.flatMap(({ parts = [] }) => parts);
    const known: ReadonlySet<unknown> = new Set([beside!, last!].flatMap(partsOf));
    const swings: readonly number[] = warm.answers.requirements
      .filter(({ asked: named }) => /^\d/.test(named!.name))
      .flatMap(({ parts = [] }) => parts.filter((one) => !known.has(one)).map(({ start }) => start));
    for (const swing of [1, 2]) assert.ok(!swings.includes(swing), `the swing at ${swing} s is tested again`);
  });
});

/**
 * Two arms held together at their tips for ten seconds, with a push on the second one from 3 s on. There
 * the hinge of the first one begins to turn at once, or its root to move.
 */
function pushed(type: "impulse" | "force", moves: "hinge" | "root", loose?: readonly number[]): AutoMovieKinematicsBaseChecking.IProps {
  const end: number = 10;
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ["first", "second"].map((id) => placeBody(id, createReachRig(id, ["y", "y"], 0.5, 0))),
    statements: [
      momentAt("start", 0), momentAt("push", 3), momentAt("end", end),
      meetAt("joins", spanOf(atMoment("start"), atMoment("end")), onBody("first", "tip"), onBody("second", "tip")),
      {
        type: "influence", id: "pushes", when: { type: "moment", at: atMoment("push") },
        law: { type: "impulse", at: onBody("second", "tip"), in: TRIAL_WORLD, impulse: { x: 1, y: 0, z: 0 } },
      },
    ],
  });
  const interval: IAutoMovieMotionInterval = { start: 0, end };
  const bent = (kind: "scalar" | "place", width: IAutoMovieStagedCurve["width"]): IAutoMovieStagedCurve => ({
    kind, width, times: Float64Array.of(0, 3, end),
    coefficients: Float64Array.from([0, 5].flatMap((rate) => Array.from({ length: width }, (_, axis) => [0, axis === 0 ? rate : 0, 0, 0]).flat())),
  });
  return {
    staging: {
      ...staging,
      statements: staging.statements.map((one) => one.statement.type === "influence" && type === "force"
        ? { ...one, statement: { ...one.statement, law: { type, at: onBody("second", "tip"), in: TRIAL_WORLD, force: { x: 1, y: 0, z: 0 } } } }
        : one),
    },
    schedule, reads, interval, masses: [], clearances: [], wanted: [], last: null,
    pieces: [0, 1].map((body): IAutoMovieResolvedPieces => ({
      body, interval, holder: -1, still: new Float64Array(2),
      place: body === 0 && moves === "root" ? bent("place", 3) : standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [body === 0 && moves === "hinge" ? bent("scalar", 1) : null, null],
    })),
    ...(loose === undefined ? {} : { loose: [{ phase: 0, bodies: Int32Array.from(loose), relations: new Int32Array() }] }),
  };
}

test("a saved look keeps the blow that explains a jump until the blow is removed", (): void => {
  const still = pushed("force", "hinge");
  const hit: AutoMovieKinematicsBaseChecking.IProps = { ...still, blows: [{ second: 3, bodies: [1] }] };
  const checkBase = (_unit: string, props: AutoMovieKinematicsBaseChecking.IProps) => AutoMovieKinematicsBaseChecking.check(props);
  const play = (props: AutoMovieKinematicsBaseChecking.IProps, seen?: ReturnType<typeof bindChecks>["looks"]) => {
    const bound = bindChecks({ checkBase }, seen);
    const checked = acceptStaged(bound.checkBase("arm", props));
    return { checked, looks: bound.looks };
  };
  const before = play(hit);
  const after = play(still);
  assert.ok(before.checked.violations.length < after.checked.violations.length);
  assert.deepEqual(play(still, before.looks).checked, after.checked);
  assert.deepEqual(play(hit, after.looks).checked, before.checked);
  const repeated = play(hit, before.looks).checked.answers.requirements;
  assert.equal(repeated.filter((one, index) => one !== before.checked.answers.requirements[index]).length, 0);
});

test("a jump of speed is judged again when what may cause it changes on a body that hangs together with it", (): void => {
  const told = (props: AutoMovieKinematicsBaseChecking.IProps): number => acceptStaged(AutoMovieKinematicsBaseChecking.check(props)).violations.length;
  const [blow, press] = (["impulse", "force"] as const).map((type) => pushed(type, "hinge"));
  assert.ok(told(press!) > told(blow!), "only a blow lets the hinge change its speed at once");
  recheck(blow!, press!);
  recheck(press!, blow!);
});

test("a jump of a root is judged again when a simulation moves it no more", (): void => {
  const told = (props: AutoMovieKinematicsBaseChecking.IProps): number => acceptStaged(AutoMovieKinematicsBaseChecking.check(props)).violations.length;
  const [free, other, led] = [[0], [1], undefined].map((loose) => pushed("force", "root", loose));
  assert.ok(told(led!) > told(free!), "a simulation may change the speed of what it moves");
  recheck(free!, led!);
  recheck(led!, free!);
  recheck(free!, other!);
});

/** What a look found behind another one, and what of it was not taken over. */
interface IRechecked {
  readonly checked: AutoMovieKinematicsBaseChecking.IChecked;
  readonly warm: AutoMovieKinematicsBaseChecking.IChecked;
  readonly tested: readonly { readonly name: string; readonly start: number; readonly end: number }[];
}
