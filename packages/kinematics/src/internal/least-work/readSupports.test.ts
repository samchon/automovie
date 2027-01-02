import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IFindings } from "./IFindings";
import type { IMovementPart } from "./IMovementPart";
import { keepAnswers } from "./keepAnswers";
import { partsWithin } from "./partsWithin";
import { prepareHeldReads } from "./prepareHeldReads";
import { readSupports } from "./readSupports";

function checkInput(
  count: number,
  statements: readonly IAutoMovieStagingStatement[],
  carried = false,
  fixed: string | null = null,
): AutoMovieKinematicsBaseChecking.IProps {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const crate: IAutoMovieRig = rigs[1]!.rig.rig;
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 4,
    instants: { land: 1, release: 2 },
    bodies: [
      { id: "floor", rig: rigs[0]!.rig.rig, fixed: true },
      ...Array.from({ length: count }, (_: unknown, i: number): playStated.IBody => ({
        id: "load" + i,
        rig: crate,
        ...(fixed === "load" + i && { fixed: true }),
        ...(carried && i === 1 && { by: { body: "load2", relation: "carries" } }),
      })),
    ],
    statements,
  });
  return {
    staging, schedule, pieces: viewPieces(staging, motion),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    clearances: [], masses: [], wanted: [], interval: motion.interval, last: null,
  };
}

/** Whether a balance was read over some time and never missed. */
function stands({ violations, untested, parts = [] }: IFindings): boolean {
  return parts.length > 0 && violations.length + untested.length === 0;
}

const seat: IAutoMovieStagingRelation = {
  type: "relation", id: "touch", meet: "surfaces", during: spanOf(atMoment("land"), atMoment("release")),
  a: onBody("floor", "face"), b: onBody("load0", "face"),
};

test("an unsupported phase keeps the positions of four answers with one empty result", (): void => {
  const input = checkInput(4, []);
  const found = acceptStaged(readSupports(input, keepAnswers(input), prepareHeldReads(input)));
  assert.equal(found.length, 4 * input.schedule.phases.length);
  assert.equal(new Set(found).size, 1);
  assert.equal(found[0]!.violations.length + found[0]!.untested.length, 0);
});

const push: IAutoMovieStagingStatement = {
  type: "influence", id: "push", when: spanOf(atMoment("land"), atMoment("release")),
  law: { type: "force", at: onBody("load0"), in: TRIAL_WORLD, force: { x: 5, y: 0, z: 0 } },
};

test("support answers distinguish an unknown force from a known zero in either edit order", (): void => {
  const unknown: AutoMovieKinematicsBaseChecking.IProps = checkInput(1, [seat, push]);
  const zero: AutoMovieKinematicsBaseChecking.IProps = {
    ...unknown, forces: [{ phase: 1, bodies: Int32Array.of(1), applied: [] }],
  };
  const pending: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(unknown));
  const held: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(zero));
  assert.deepEqual(pending.answers.supports.map((one: IFindings): number => one.untested.length), [0, 1, 0]);
  assert.deepEqual(pending.answers.supports[1]!.untested.map(({ interval }) => interval), [{ start: 1, end: 2 }]);
  assert.deepEqual(held.answers.supports.map(stands), [false, true, false]);
  assert.deepEqual(held.answers.supports.map(({ parts }) => parts ?? []), [
    [], [{ start: 1, end: 2, faults: [], missing: null }], [],
  ]);
  assert.equal(held.answers.supports[1]!.asked?.name, "1/1");
  assert.deepEqual(held.answers.supports[1]!.asked?.interval, { start: 1, end: 2 });
  for (const [input, expected] of [[unknown, pending], [zero, held]] as const)
    for (const [previous, checked] of [[unknown, pending], [zero, held]] as const) {
      const next: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...input, last: { ...previous, checked } }));
      assert.deepEqual(next, expected);
      if (input === previous) assert.equal(next.answers.supports[1], checked.answers.supports[1]);
      else assert.notEqual(next.answers.supports[1], checked.answers.supports[1]);
    }
});

test.each(["held", "delayed"] as const)("support follows the source of a %s contact and its carrier", (clock) => {
  const frame = onBody("load1");
  const contact: IAutoMovieStagingRelation = {
    ...meetAt("touch", seat.during, clock === "held"
      ? { type: "held", frame, at: atMoment("land") }
      : { type: "delayed", frame, seconds: 0.5 }, onBody("load0", "face")),
    friction: 0.6,
  };
  const carries: IAutoMovieStagingRelation = {
    type: "relation", id: "carries", meet: "frames", during: spanOf(atMoment("start")),
    a: onBody("load2"), b: frame, lead: 1,
  };
  for (const change of ["frame", "carrier", "payload"] as const) {
    const carried = change !== "frame";
    const mass = { type: "mass" as const, bodies: ["load2"] };
    const supportFrame: IAutoMovieStagingRelation = change !== "payload" ? contact : {
      ...contact,
      a: clock === "held"
        ? { type: "held", frame: mass, at: atMoment("land") }
        : { type: "delayed", frame: mass, seconds: 0.5 },
    };
    const input = carried ? checkInput(3, [supportFrame, carries], true) : checkInput(2, [supportFrame]);
    const source = change === "carrier" ? 3 : 2;
    if (carried) assert.ok(input.pieces.some(({ body, holder }) => body === 2 && holder >= 0));
    const support = (checked: AutoMovieKinematicsBaseChecking.IChecked): IFindings => {
      const answer = checked.answers.supports.find(({ asked }) => asked?.name === "1/1");
      assert.ok(answer);
      assert.deepEqual(answer.asked?.interval, { start: 1, end: 2 });
      assert.deepEqual(answer.untested, []);
      return answer;
    };
    // The held contact reads 1 s, the delayed contact reads [0.5, 1.5].
    // A later move inside the checked phase cannot move either contact.
    let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
    for (const [x, later, reuse] of [
      [0, 0, false], [0, 2, true], [2, 2, false], [2, 0, true], [0, 0, false],
    ] as const) {
      // A held frame at a cut uses its incoming value. The delayed
      // contact sees one stationary piece for the full source interval.
      const times = clock === "held" ? Float64Array.of(0, 1, 1.75, 4) : Float64Array.of(0, 1.75, 4);
      const coefficients = new Float64Array(12 * (times.length - 1));
      // The payload contributes half the mass of the carrying pair.
      const scale = change === "payload" ? 2 : 1;
      coefficients[0] = x * scale;
      coefficients[coefficients.length - 12] = later * scale;
      const pieces = input.pieces.map((one) => one.body !== source ? one : {
        ...one,
        place: {
          ...standCurve("place", [x, 0, 0], one.interval),
          times,
          coefficients,
        },
      });
      const cold = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...input, pieces }));
      const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...input, pieces, last }));
      const answer = support(checked);
      assert.deepEqual(answer, support(cold));
      assert.equal(stands(answer), x === 0);
      if (x !== 0) assert.ok(answer.violations.some(({ remains }) => remains.value < -1));
      if (last) assert.equal(answer === support(last.checked), reuse);
      last = { ...input, pieces, checked };
    }
  }
});

test("a contact on a common mass is read again where only what that mass carries moves", (): void => {
  const statements: readonly IAutoMovieStagingStatement[] = [
    { ...meetAt("touch", seat.during, { type: "mass", bodies: ["load2"] }, onBody("load0", "face")), friction: 0.6 },
    { type: "relation", id: "carries", meet: "frames", during: spanOf(atMoment("start")), a: onBody("load2"), b: onBody("load1"), lead: 1 },
  ];
  const input = checkInput(3, statements, true, "load2");
  // Half of the common mass is carried, so its centre goes half as far as the load.
  const carrying = (aside: number, sway: number): AutoMovieKinematicsBaseChecking.IProps => ({
    ...input,
    pieces: input.pieces.map((one) => one.body !== 2 ? one : { ...one, place: swayCurve([2 * aside, 0, 0], 2 * sway) }),
  });
  const support = ({ answers }: AutoMovieKinematicsBaseChecking.IChecked): IFindings => {
    const found = answers.supports.find(({ asked }) => asked?.name === "1/1")!;
    assert.deepEqual(found.untested, []);
    return found;
  };
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  for (const aside of [0, 2, 2, 0]) {
    const props = carrying(aside, 0);
    const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, last }));
    assert.deepEqual(support(checked), support(acceptStaged(AutoMovieKinematicsBaseChecking.check(props))));
    assert.equal(stands(support(checked)), aside === 0);
    last = { ...props, checked };
  }

  // The frame of the contact is fitted. Only the parts in which it sways are read again.
  const [before, now] = [carrying(0, 0), carrying(0, 0.001)];
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(before));
  const warm = support(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...now, last: { ...before, checked } })));
  assert.deepEqual(warm, support(acceptStaged(AutoMovieKinematicsBaseChecking.check(now))));
  const known = support(checked).parts!;
  assert.deepEqual(warm.parts!.filter((one) => !known.includes(one)).map(({ start, end }) => [start, end]), [[1.4, 1.5], [1.5, 1.6]]);
  assert.equal(warm.parts!.length, 4);
});

test("support reporting separates a push beyond the number range, shear and twist from an edge that is missed by a distance", () => {
  const input = checkInput(1, [seat, push]);
  const phase = 1;
  const { interval } = input.schedule.phases[phase]!;
  const statement = input.staging.statements.findIndex((one) => one.statement.type === "influence");
  const read = (x: number, y: number, z: number): IFindings => {
    const force = standCurve("place", [x, 0, 0], interval);
    const moment = standCurve("place", [0, y, z], interval);
    const props = {
      ...input,
      forces: [{ phase, bodies: Int32Array.of(1), applied: [{ statement, force, moment }] }],
    };
    return acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)))[phase]!;
  };
  const beyond = read(Infinity, 0, 0);
  assert.deepEqual(beyond.violations, []);
  assert.ok(beyond.untested.some(({ missing }) => missing.includes("finite range")));
  assert.ok(stands(read(0, 0, 0)));
  // A 10 kg load on a one-metre square. Neither pure shear nor a
  // vertical couple this large can be relieved by shifting its centre.
  for (const [x, y] of [[200, 0], [0, 200]] as const) {
    const result = read(x, y, 0);
    assert.deepEqual(result.untested, []);
    assert.deepEqual(result.violations.map(({ remains }) => remains.value), [-Infinity]);
    const limit = result.violations[0]!.against?.find((one) => one.type === "limit");
    assert.ok(limit?.type === "limit" && limit.field === "friction" && limit.asked);
    const needed = x ? x / 98.1 : y * Math.sqrt(3) / (98.1 * Math.SQRT2);
    assert.ok(Math.abs(limit.asked.value - needed) < 1e-6);
  }
  const finite = read(0, 0, 200);
  assert.deepEqual(finite.untested, []);
  assert.ok(finite.violations.some(({ remains }) => remains.value > -Infinity && remains.value < 0));
});

test("moving an applied load off the patch invalidates balance with unchanged bodies and force", (): void => {
  const weight = { x: 0, y: -100, z: 0 };
  const input = checkInput(1, [seat, {
    type: "influence", id: "press", when: spanOf(atMoment("land"), atMoment("release")),
    law: { type: "force", at: onBody("load0"), in: TRIAL_WORLD, force: weight },
  }]);
  const phase: number = 1;
  const { interval } = input.schedule.phases[phase]!;
  const statement = input.staging.statements.findIndex((one) => one.statement.type === "influence");
  const force = standCurve("place", [weight.x, weight.y, weight.z], interval);
  const at = (x: number): AutoMovieKinematicsBaseChecking.IProps => ({
    ...input,
    forces: [{
      phase, bodies: Int32Array.of(1),
      applied: [{ statement, force, moment: null, at: standCurve("place", [x, 0, 0], interval) }],
    }],
  });
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  for (const x of [0, 2, 2, 0, 0]) {
    const props = at(x);
    const fresh: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(props));
    const next: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, last }));
    const support = next.answers.supports[phase]!;
    assert.deepEqual(next, fresh);
    assert.deepEqual(support.untested, []);
    assert.equal(stands(support), x === 0);
    if (x === 2) {
      // 100 N at x = 2 m alone supplies more moment than the two
      // downward loads together can place within the half-metre patch.
      assert.deepEqual(support.violations.map((one) => one.interval), [interval]);
      assert.ok(support.violations[0]!.remains.value < 0);
    }
    if (last !== null) {
      const previous: IFindings = last.checked.answers.supports[phase]!;
      assert.equal(support === previous, stands(previous) === stands(support));
    }
    last = { ...props, checked: next };
  }
});

test("a second look reads each contact once for all bodies that stand", (): void => {
  const count: number = 6;
  const input: AutoMovieKinematicsBaseChecking.IProps = checkInput(count, Array.from({ length: count }, (_: unknown, i: number): IAutoMovieStagingRelation =>
    ({ ...seat, id: "touch" + i, b: onBody("load" + i, "face") })));
  const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(input));
  let visits: number = 0;
  const again: AutoMovieKinematicsBaseChecking.IProps = {
    ...input, last: { ...input, checked },
    reads: { ...input.reads, statements: input.reads.statements.map((one) => ({ ...one, get values() { ++visits; return one.values; } })) },
  };
  const found: readonly IFindings[] = acceptStaged(readSupports(again, keepAnswers(again), prepareHeldReads(again)));
  assert.deepEqual(found, checked.answers.supports);
  // A phase without a contact asks nothing, so it has nothing to keep.
  const kept: readonly IFindings[] = found.filter((one: IFindings, i: number): boolean => one === checked.answers.supports[i]);
  assert.deepEqual([kept.length, kept.every(stands)], [count, true]);
  assert.equal(visits, count);
});

/** Both loads cross the centre of the floor at 1.5 s, halfway through contact. */
function translations(contact: IAutoMovieStagingRelation) {
  const input = checkInput(2, [contact, { ...contact, id: "other", b: onBody("load1", "face") }]);
  return (a: number, b: number): AutoMovieKinematicsBaseChecking.IProps => ({
    ...input,
    pieces: input.pieces.map((one) => {
      if (one.body === 0) return one;
      const distance = one.body === 1 ? a : b;
      const y = one.place!.coefficients[4]!;
      const z = one.place!.coefficients[8]!;
      return { ...one, place: lineCurve("place", 0, 4, [-3 * distance / 8, y, z], [5 * distance / 8, y, z]) };
    }),
  });
}

test("a planted patch keeps its first edge as each translating load tips past it", () => {
  const travel = translations(seat);
  for (const distances of [[1.3, 1.3], [1.25, 1.3], [1.3, 1.25]] as const) {
    const props = travel(distances[0], distances[1]);
    const answers = acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)));
    const groups = answers.filter(({ asked }) => asked?.name.startsWith("1/"));
    assert.deepEqual(groups.map(({ asked }) => asked!.name), ["1/1", "1/2"]);
    for (const [index, group] of groups.entries()) {
      assert.deepEqual(group.untested, []);
      assert.equal(group.violations.length, 1);
      const miss = group.violations[0]!;
      assert.equal(miss.interval.end, 2);
      assert.equal(miss.worst, 2);
      const witness = group.parts?.flatMap(({ faults }) => faults).at(-1)?.remains.reserve;
      assert.equal(witness?.second, 2);
      assert.equal(witness?.side, "left");
      // At 1 s the right edge is 0.5 - d/8. At 2 s the 2 kg offset
      // puts the centre of the 10 kg load at d/8 + 0.2.
      const reserve = 0.5 - distances[index]! / 4 - 0.2;
      assert.ok(miss.remains.value < 0);
      assert.ok(Math.abs(miss.remains.value - reserve) <= props.staging.staging.tolerance.distance);
    }
  }
});

test("editing either of two independent translations to 1.30 m rechecks only its support", () => {
  // Constant speed requires free travel along x without a friction force.
  const travel = translations({ ...seat, hold: { x: { type: "open" } }, friction: 0 });
  const final = travel(1.3, 1.3);
  const read = (last: AutoMovieKinematicsBaseChecking.ILast | null) => {
    const props = { ...final, last };
    let operations = 0;
    let live = 0;
    const result = readSupports(props, keepAnswers(props), prepareHeldReads(props), {
      debit(resource, count = 1) { if (resource === "operations") operations += count; },
      reserve(bytes) {
        live += bytes;
        return () => { live -= bytes; };
      },
    });
    assert.equal(live, 0);
    const answers = acceptStaged(result);
    return { result, operations, groups: answers.filter(({ asked }) => asked?.name.startsWith("1/")) };
  };
  const cold = read(null);
  assert.deepEqual(cold.groups.map(({ asked }) => asked!.name), ["1/1", "1/2"]);
  assert.ok(cold.groups.every(stands));
  const work = [travel(1.25, 1.3), travel(1.3, 1.25)].map((previous, changed) => {
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(previous));
    const warm = read({ ...previous, checked });
    assert.deepEqual(warm.result, cold.result);
    for (const [index, answer] of warm.groups.entries()) {
      const prior = checked.answers.supports.find(({ asked }) => asked?.name === answer.asked!.name);
      assert.ok(prior);
      assert.equal(answer === prior, index !== changed, answer.asked!.name);
    }
    assert.ok(warm.operations > 0);
    return warm.operations;
  });
  assert.equal(work[0]! + work[1]!, cold.operations);
});

test("a balance is read again only where the bodies or their contacts move otherwise", (): void => {
  const [before, now] = [swayed(0), swayed(0.01)];
  const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(before));
  const cold: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(now));
  const warm: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...now, last: { ...before, checked } }));
  assert.deepEqual(warm, cold);
  const parts = (one: AutoMovieKinematicsBaseChecking.IChecked) => one.answers.supports[1]!.parts!;
  const tested = parts(warm).filter((one) => !parts(checked).includes(one)).map(({ start, end }) => [start, end]);
  assert.deepEqual(tested, [[1.4, 1.5], [1.5, 1.6]]);
  assert.equal(parts(warm).length, 4);
});

test("a balance of another play stands only where both plays had one answer to it before", (): void => {
  const [still, aside, further] = [swayed(0), swayed(0.01), swayed(0.02)];
  const look = (props: AutoMovieKinematicsBaseChecking.IProps, last: AutoMovieKinematicsBaseChecking.ILast | null, ...beside: readonly AutoMovieKinematicsBaseChecking.ILast[]): AutoMovieKinematicsBaseChecking.ILast => ({
    ...props, checked: acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, last, beside })), before: last?.checked.answers ?? null,
  });
  const balance = ({ checked }: AutoMovieKinematicsBaseChecking.ILast): IFindings => checked.answers.supports[1]!;
  const first: AutoMovieKinematicsBaseChecking.ILast = look(still, null);
  const second: AutoMovieKinematicsBaseChecking.ILast = look(aside, first);

  // The same looks once more take everything, one behind the other.
  const again: AutoMovieKinematicsBaseChecking.ILast = look(still, null, first);
  assert.equal(balance(again), balance(first));
  assert.equal(balance(look(aside, again, second)), balance(second));

  // Behind another look the balance is read on from other loads, and so it is where nobody tells what was before.
  const other: AutoMovieKinematicsBaseChecking.ILast = look(further, null, first);
  assert.notEqual(balance(other), balance(first));
  const { before: _before, ...unnamed } = second;
  for (const [last, beside] of [[other, second], [null, second], [again, first], [again, unnamed]] as const) {
    const found: AutoMovieKinematicsBaseChecking.ILast = look(aside, last, beside);
    assert.notEqual(balance(found), balance(second));
    assert.deepEqual(found, look(aside, last));
  }
});

test.each([32, 64])("a balance near the end of %d parts reads only the overlapping motion", (count): void => {
  let ends: number = 0;
  const visited: number[] = [];
  const parts: IMovementPart[] = Array.from({ length: count }, (_, start) => ({
    start,
    get end(): number { ++ends; return start + 1; },
    get still(): boolean { visited.push(start); return start % 2 === 0; },
  }));
  const cut: number = count - 2;
  assert.deepEqual(partsWithin(parts, { start: cut - 0.25, end: cut + 1 }), [
    { start: cut - 0.25, end: cut, still: false },
    { start: cut, end: cut + 1, still: true },
  ]);
  assert.deepEqual(visited, [cut - 1, cut]);
  // One initial bound, five or six bisections and the two clipped ends.
  assert.ok(ends <= (count === 32 ? 8 : 9), String(ends));
});

test("support answers stay within the request even when a load slips just outside it", (): void => {
  const unknown: AutoMovieKinematicsBaseChecking.IProps = swayed(0.02, push);
  const zero: AutoMovieKinematicsBaseChecking.IProps = { ...unknown, forces: [{ phase: 1, bodies: Int32Array.of(1), applied: [] }] };
  for (const input of [zero, unknown]) {
    const before: AutoMovieKinematicsBaseChecking.ILast = { ...input, checked: acceptStaged(AutoMovieKinematicsBaseChecking.check(input)) };
    for (const [start, end, slips] of [
      [1, 1.2, false], [1, 1.4, false], [1.6, 2, false], [1, 1, false], [2, 2, false],
      [1.4, 1.4, true], [1.5, 1.5, true], [1.6, 1.6, false],
      [1.5 - Number.EPSILON, 1.5 - Number.EPSILON, true],
      [1.5 + Number.EPSILON, 1.5 + Number.EPSILON, true],
    ] as const) {
      const interval = { start, end };
      const now: AutoMovieKinematicsBaseChecking.IProps = { ...input, interval };
      const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check(now));
      const found: IFindings = checked.answers.supports[1]!;
      assert.deepEqual(found.untested.map((one) => one.interval), input === unknown ? [interval] : []);
      assert.deepEqual(found.parts!.map(({ start, end }) => ({ start, end })), input === zero ? [interval] : []);
      assert.deepEqual(found.violations.map((one) => [one.interval, one.worst, one.remains.value]),
        input === zero && slips ? [[interval, start, -Infinity]] : []);
      for (const last of [before, { ...now, checked }]) {
        const again: AutoMovieKinematicsBaseChecking.IProps = { ...now, last };
        assert.deepEqual(acceptStaged(readSupports(again, keepAnswers(again), prepareHeldReads(again)))[1], found);
      }
      const back: AutoMovieKinematicsBaseChecking.IProps = { ...input, last: { ...now, checked } };
      assert.deepEqual(acceptStaged(readSupports(back, keepAnswers(back), prepareHeldReads(back)))[1], before.checked.answers.supports[1]);
    }
  }
});

/** A load on a floor that goes aside between 1.4 and 1.6 s by twice a way, and back. */
function swayed(way: number, ...forces: IAutoMovieStagingStatement[]): AutoMovieKinematicsBaseChecking.IProps {
  const input: AutoMovieKinematicsBaseChecking.IProps = checkInput(1, [seat, ...forces]);
  return {
    ...input, pieces: input.pieces.map((one) => {
      if (one.body !== 1) return one;
      return { ...one, place: swayCurve(Array.from({ length: 3 }, (_, axis) => one.place!.coefficients[4 * axis]!), way) };
    }),
  };
}

/** A place that goes aside between 1.4 and 1.6 s by a way, and back. */
function swayCurve([x, y, z]: readonly number[], way: number): IAutoMovieStagedCurve {
  const rises: number = way / 0.1;
  const cubics: readonly (readonly number[])[] = [
    [0, 0, 0, 0], [0, 0, 3 * rises / 0.1, -2 * rises / 0.01], [way, 0, -3 * rises / 0.1, 2 * rises / 0.01], [0, 0, 0, 0],
  ];
  return {
    kind: "place", width: 3, times: Float64Array.of(0, 1.4, 1.5, 1.6, 4),
    coefficients: Float64Array.from(cubics.flatMap(([a, b, c, d]) => [x! + a!, b!, c!, d!, y!, 0, 0, 0, z!, 0, 0, 0])),
  };
}

test.each([1e-14, 1e-12])("a time of %d s, over which a place changes by rounding, asks for no force", (length): void => {
  const input: AutoMovieKinematicsBaseChecking.IProps = checkInput(1, [seat]);
  const [cut, step]: readonly number[] = [1.5, 1e-16];
  const pieces = input.pieces.map((one): AutoMovieKinematicsBaseChecking.IProps["pieces"][number] => {
    if (one.body !== 1) return one;
    const [x, y, z]: readonly number[] = Array.from({ length: 3 }, (_, axis) => one.place!.coefficients[4 * axis]!);
    const bend: number = (3 * step!) / (length * length);
    const back: number = (-2 * step!) / AutoMovieGeometryMath.pow(length, 3);
    return { ...one, place: {
      kind: "place", width: 3, times: Float64Array.of(0, cut!, cut! + length, 4),
      coefficients: Float64Array.of(
        x!, 0, 0, 0, y!, 0, 0, 0, z!, 0, 0, 0,
        x!, 0, bend!, back!, y!, 0, 0, 0, z!, 0, 0, 0,
        x!, 0, 0, 0, y!, 0, 0, 0, z!, 0, 0, 0,
      ),
    } };
  });
  const [, borne] = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...input, pieces })).answers.supports;
  assert.deepEqual([borne!.violations, borne!.untested], [[], []]);
  assert.deepEqual(borne!.parts!.map(({ start, end }) => [start, end]), [[1, cut], [cut! + length, 2]]);
});

test("a thing without joints is moved from outside and only has to lie on what bears it", (): void => {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const jointed: IAutoMovieRig = rigs[1]!.rig.rig;
  const thing: IAutoMovieRig = { ...jointed, joints: [], links: [jointed.links[0]!] };
  /** What is missing over a second in which the thing goes along +X on a floor of 1 m, from a place and with an even acceleration. */
  function missing(rig: IAutoMovieRig, from: number, acceleration: number): readonly number[] {
    return misses(rig, from, acceleration).map(({ remains }): number => remains.value);
  }
  // The friction of 0.6 gives 5.9 m/s2 at most, so whoever moves the thing gives the 8 m/s2.
  assert.deepEqual(missing(thing, 0, 0), []);
  assert.deepEqual(missing(thing, 0, 8), []);
  // Its middle lies 0.4 m beyond the edge at the begin and goes on by a t^2 / 2 in 0.2 s, which no push from the side makes up for.
  for (const [acceleration, beyond] of [[0, 0.4], [8, 0.56]] as const) {
    const [amount, ...rest] = missing(thing, 0.9, acceleration);
    assert.ok(amount !== undefined && Math.abs(Math.abs(amount) - beyond) <= 1e-6, `${amount} m at ${acceleration} m/s2`);
    assert.deepEqual(rest, []);
  }
  // What has joints moves itself, by its contacts alone.
  assert.deepEqual(missing(jointed, -0.2, 0), []);
  assert.equal(missing(jointed, -0.2, 8).length, 1);
});

test("a platform with a jointed load needs friction for the whole group in either body order", (): void => {
  const [floor, load] = partedLoad().staging.bodies.map(({ rig }) => rig.rig);
  const platform: IAutoMovieRig = {
    ...load!, id: "platform", joints: [], links: [load!.links[0]!],
    sites: [load!.sites![0]!, { ...floor!.sites![0]!, id: "top" }],
  };
  const contact: IAutoMovieStagingRelation = {
    ...seat, during: spanOf(atMoment("start")), hold: { x: { type: "open" }, z: { type: "open" } },
  };
  for (const reversed of [false, true])
    for (const acceleration of [0, 8]) {
      const carried: playStated.IBody[] = [platform, load!].map((rig, index) => ({
        id: index ? "load" : "platform", rig, place: [[-0.2, 0, acceleration / 2], 0, 0],
      }));
      const { staging, schedule, motion } = playStated({
        end: 0.2,
        bodies: [{ id: "floor", rig: floor!, fixed: true }, ...(reversed ? carried.reverse() : carried)],
        statements: [
          { ...contact, b: onBody("platform", "face") },
          { ...contact, id: "onTop", a: onBody("platform", "top"), b: onBody("load", "face") },
        ],
      });
      const input: AutoMovieKinematicsBaseChecking.IProps = {
        staging, schedule, pieces: viewPieces(staging, motion),
        reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
        clearances: [], masses: [], wanted: [], interval: motion.interval, last: null,
      };
      const answers = acceptStaged(readSupports(input, keepAnswers(input), prepareHeldReads(input)));
      const group = answers.filter(({ asked }) => asked?.name.endsWith("/1,2"));
      assert.equal(group.length, 1);
      assert.deepEqual(group[0]!.untested, []);
      assert.deepEqual(group[0]!.violations.map(({ remains }) => remains.value), acceleration ? [-Infinity] : []);
    }
});

test("where no force would do the friction is named with what is asked of it, and without weight nothing is asked", (): void => {
  const jointed: IAutoMovieRig = partedLoad().staging.bodies[1]!.rig.rig;
  const [miss, ...rest] = misses(jointed, -0.2, 8);
  assert.deepEqual([rest.length, miss!.remains.value], [0, -Infinity]);
  const [limit, ...others] = miss!.against ?? [];
  assert.deepEqual(others, []);
  assert.ok(limit?.type === "limit" && limit.asked !== undefined);
  assert.deepEqual([limit.body, limit.field, limit.limit.value], ["load", "friction", 0.6]);
  // What speeds the load up by 8 m/s2 pushes 8 / 9.81 of its weight aside.
  assert.ok(Math.abs(limit.asked.value - 8 / 9.81) <= 1e-4, `${limit.asked.value}`);
  assert.deepEqual(misses(jointed, -0.2, 8, true), []);
});

test("a friction that nothing states leaves the balance untested and keeps every miss that needs none", (): void => {
  const jointed: IAutoMovieRig = partedLoad().staging.bodies[1]!.rig.rig;
  /** The same rig over a floor, with no material that states a friction on either side. */
  const read = (from: number, acceleration: number): IFindings => {
    const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
    const bare = (rig: IAutoMovieRig): IAutoMovieRig => ({ ...rig, materials: rig.materials?.map(({ friction: _, ...one }) => one) });
    const { staging, schedule, motion }: playStated.IPlayed = playStated({
      end: 0.2,
      bodies: [{ id: "floor", rig: bare(rigs[0]!.rig.rig), fixed: true }, { id: "load", rig: bare(jointed), place: [[from, 0, acceleration / 2], 0, 0] }],
      statements: [{
        type: "relation", id: "touch", meet: "surfaces", during: spanOf(atMoment("start")),
        a: onBody("floor", "face"), b: onBody("load", "face"), hold: { x: { type: "open" }, z: { type: "open" } },
      }],
    });
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule, pieces: viewPieces(staging, motion),
      reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      clearances: [], masses: [], wanted: [], interval: motion.interval, last: null,
    };
    const [found, ...rest] = acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)));
    assert.deepEqual(rest, []);
    return found!;
  };
  const unstated = ({ untested }: IFindings): boolean =>
    untested.length > 0 && untested.every(({ missing }) => missing.includes("states no friction"));
  // Over the floor nothing misses, and a push across stays unproved all the same.
  for (const acceleration of [0, 8]) {
    const found: IFindings = read(-0.2, acceleration);
    assert.deepEqual(found.violations, []);
    assert.ok(unstated(found), `${acceleration}`);
  }
  // The centre of mass lies 0.1 m beyond the edge of the floor, which no friction helps.
  const beyond: IFindings = read(0.4, 0);
  assert.ok(beyond.violations.length > 0);
  assert.ok(unstated(beyond));
});

/** What is missed over a second in which a load goes along +X on a floor of 1 m, from a place and with an even acceleration. */
function misses(rig: IAutoMovieRig, from: number, acceleration: number, weightless: boolean = false): IFindings["violations"] {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 0.2,
    ...(weightless ? { gravity: { x: 0, y: 0, z: 0 } } : {}),
    bodies: [{ id: "floor", rig: rigs[0]!.rig.rig, fixed: true }, { id: "load", rig, place: [[from, 0, acceleration / 2], 0, 0] }],
    statements: [{
      type: "relation", id: "touch", meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody("floor", "face"), b: onBody("load", "face"), hold: { x: { type: "open" }, z: { type: "open" } },
    }],
  });
  const props: AutoMovieKinematicsBaseChecking.IProps = {
    staging, schedule, pieces: viewPieces(staging, motion),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    clearances: [], masses: [], wanted: [], interval: motion.interval, last: null,
  };
  const [found, ...rest] = acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)));
  assert.deepEqual([rest, found?.untested ?? []], [[], []]);
  const violations: IFindings["violations"] = found?.violations ?? [];
  // Whoever checks the whole movement hears the same limits.
  assert.deepEqual(
    acceptStaged(AutoMovieKinematicsBaseChecking.check(props)).violations.flatMap(({ of, against }) => (of.type === "limit" && of.field === "support" ? [against] : [])),
    violations.map(({ against }) => against),
  );
  return violations;
}

test("support answers retain empty slots without reading joint coordinates for unborne bodies", (): void => {
  let visits: number = 0;
  function observe(input: AutoMovieKinematicsBaseChecking.IProps): readonly IFindings[] {
    visits = 0;
    const bodies: readonly IAutoMovieResolvedBody[] = input.staging.bodies.map(
      (body: IAutoMovieResolvedBody): IAutoMovieResolvedBody => ({
        ...body,
        rig: {
          ...body.rig,
          get coordinates(): IAutoMovieResolvedRig["coordinates"] {
            ++visits;
            return body.rig.coordinates;
          },
        },
      }),
    );
    const props: AutoMovieKinematicsBaseChecking.IProps = { ...input, staging: { ...input.staging, bodies } };
    return acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)));
  }
  const empty: IFindings = { violations: [], untested: [] };
  const grounded: AutoMovieKinematicsBaseChecking.IProps = checkInput(1, [seat]);
  const found: readonly IFindings[] = observe(grounded);
  assert.deepEqual(found.map(stands), [false, true, false]);
  assert.ok(visits > 0);
  for (const count of [8, 16, 32]) {
    assert.deepEqual(observe(checkInput(count, [])), Array<IFindings>(count).fill(empty));
    assert.equal(visits, 0);
  }
  const loose: AutoMovieKinematicsBaseChecking.ILoose = {
    phase: 1, bodies: new Int32Array(), relations: grounded.schedule.phases[1]!.relations,
  };
  assert.deepEqual(observe({ ...grounded, loose: [loose] }), [empty, empty, empty]);
  assert.equal(visits, 0);
  assert.deepEqual(observe({ ...grounded, loose: [{ ...loose, bodies: Int32Array.of(1) }] }), [empty, empty]);
  assert.equal(visits, 0);
  const supported = observe(grounded);
  assert.deepEqual(supported, found);
  assert.notEqual(supported[0], found[0]);
  assert.equal(supported[0], supported[2]);
  assert.ok(visits > 0);
});

test("free bodies touching only each other in mid-air are treated as a flight with zero support reads", (): void => {
  const open = { type: "open" } as const;
  const bump: IAutoMovieStagingRelation = {
    type: "relation",
    id: "bump",
    meet: "frames",
    during: spanOf(atMoment("land"), atMoment("release")),
    a: onBody("load0", "face"),
    b: onBody("load1", "face"),
    hold: { turnX: open, turnY: open, turnZ: open },
  };
  let visits: number = 0;
  function run(statements: readonly IAutoMovieStagingStatement[]): readonly IFindings[] {
    visits = 0;
    const raw: AutoMovieKinematicsBaseChecking.IProps = checkInput(2, statements);
    const bodies: readonly IAutoMovieResolvedBody[] = raw.staging.bodies.map(
      (body: IAutoMovieResolvedBody): IAutoMovieResolvedBody => ({
        ...body,
        rig: {
          ...body.rig,
          get coordinates(): IAutoMovieResolvedRig["coordinates"] {
            ++visits;
            return body.rig.coordinates;
          },
        },
      }),
    );
    const props: AutoMovieKinematicsBaseChecking.IProps = { ...raw, staging: { ...raw.staging, bodies } };
    return acceptStaged(readSupports(props, keepAnswers(props), prepareHeldReads(props)));
  }

  // Two ungrounded bodies bumping in mid-air: zero external support -> flight, zero violations, zero coordinate reads.
  const airborne = run([bump]);
  assert.equal(airborne.length, 6);
  assert.ok(airborne.every(({ violations, untested }) => violations.length === 0 && untested.length === 0));
  assert.equal(visits, 0);

  // Negative control: grounding one of the two bodies grounds the connected pair and runs support checks.
  const grounded = run([bump, seat]);
  assert.ok(grounded.some(stands), "grounding load0 must evaluate support on the connected component");
  assert.ok(visits > 0, "grounded component must evaluate support");
});

test("an unchanged support phase reuses its whole answer when only a neighbouring phase moves", (): void => {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const { staging, schedule, motion }: playStated.IPlayed = playStated({
    end: 3,
    instants: { p1: 1, p2: 2 },
    bodies: [
      { id: "floor", rig: rigs[0]!.rig.rig, fixed: true },
      { id: "load0", rig: rigs[1]!.rig.rig },
    ],
    statements: [
      {
        type: "relation", id: "touch0", meet: "surfaces",
        during: spanOf(atMoment("start"), atMoment("p1")),
        a: onBody("floor", "face"), b: onBody("load0", "face"),
      },
      {
        type: "relation", id: "touch1", meet: "surfaces",
        during: spanOf(atMoment("p1"), atMoment("p2")),
        a: onBody("floor", "face"), b: onBody("load0", "face"),
      },
      {
        type: "relation", id: "touch2", meet: "surfaces",
        during: spanOf(atMoment("p2")),
        a: onBody("floor", "face"), b: onBody("load0", "face"),
      },
    ],
  });
  const basePieces = viewPieces(staging, motion);
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const makeProps = (shiftMid: number, shiftFirst: number = 0): AutoMovieKinematicsBaseChecking.IProps => ({
    staging,
    schedule,
    reads,
    clearances: [],
    masses: [],
    wanted: [],
    interval: motion.interval,
    last: null,
    pieces: basePieces.map((one) => {
      if (one.body !== 1) return one;
      const x0: number = one.place!.coefficients[0]!;
      const y0: number = one.place!.coefficients[4]!;
      const z0: number = one.place!.coefficients[8]!;
      const times = Float64Array.of(0, 1, 1.5, 2, 3);
      const r: number = shiftMid / 0.5;
      const cubics: readonly (readonly number[])[] = [
        [shiftFirst, 0, 0, 0],
        [0, 0, (3 * r) / 0.5, (-2 * r) / 0.25],
        [shiftMid, 0, (-3 * r) / 0.5, (2 * r) / 0.25],
        [0, 0, 0, 0],
      ];
      return {
        ...one,
        place: {
          kind: "place",
          width: 3,
          times,
          coefficients: Float64Array.from(
            cubics.flatMap(([a, b, c, d]) => [x0 + a!, b!, c!, d!, y0, 0, 0, 0, z0, 0, 0, 0]),
          ),
        },
      };
    }),
  });

  const before = makeProps(0);
  const checkedBefore = acceptStaged(AutoMovieKinematicsBaseChecking.check(before));
  assert.equal(checkedBefore.answers.supports.length, 3);
  assert.ok(checkedBefore.answers.supports.every(stands));

  // Edit strictly inside phase 1 [1, 2]; phase 0 [0, 1] touches 1.0 only at its end and its anchor is 0.0.
  const midEdited = makeProps(0.02);
  const coldMid = acceptStaged(AutoMovieKinematicsBaseChecking.check(midEdited));
  const warmMid = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    ...midEdited,
    last: { ...before, checked: checkedBefore },
  }));
  assert.deepEqual(warmMid, coldMid);
  assert.equal(
    warmMid.answers.supports[0],
    checkedBefore.answers.supports[0],
    "phase 0 [0, 1] must reuse its whole support answer when only [1, 2] moves",
  );
  assert.notEqual(warmMid.answers.supports[1], checkedBefore.answers.supports[1]);

  // Negative control: moving phase 0 [0, 1] invalidates phase 0.
  const firstEdited = makeProps(0, 0.9);
  const coldFirst = acceptStaged(AutoMovieKinematicsBaseChecking.check(firstEdited));
  const warmFirst = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    ...firstEdited,
    last: { ...before, checked: checkedBefore },
  }));
  assert.deepEqual(warmFirst, coldFirst);
  assert.notEqual(warmFirst.answers.supports[0], checkedBefore.answers.supports[0]);
  assert.ok(warmFirst.answers.supports[0]!.violations.length > 0);
});
