import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanArms } from "./drawHumanArms";

test("either fitted shoulder dimension changes the arm query independently", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const read = (half: number, turn: number) => drawHumanArms.input(
    body, [{ own }], { arm: false, hand: false }, { left: {}, right: {} }, { half, turn },
  );
  const base = read(64, 0.5);
  assert.deepEqual(read(64, 0.5), base);
  assert.notDeepEqual(read(72, 0.5), base);
  assert.notDeepEqual(read(64, 0.75), base);
  const slanted = (depth: number, height: number) => drawHumanArms.input(
    body, [{ own }], { arm: false, hand: false }, { left: {}, right: {} },
    { half: 64, turn: 0.5, base: height, depths: [[height, 0], [body.sideNeckPointHeight, depth]] },
  );
  const fitted = slanted(10, body.acromialHeight);
  assert.notDeepEqual(slanted(15, body.acromialHeight), fitted);
  assert.notDeepEqual(slanted(10, body.acromialHeight - 5), fitted);
});

test("two different finger tapes share one shoulder and keep their own digits", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const read = (measures: Parameters<typeof drawHumanArms.input>[0]) => drawHumanArms.input(measures, [{ own }, { own }], { arm: false, hand: true },
    { left: { indexFingerGirth: 56 }, right: { indexFingerGirth: 62 } });
  const plain = read(body);
  // The back tape reads the rows that are drawn anyway, so it asks for no others.
  assert.deepEqual(read({ ...body, acrossBackShoulderWidth: 410 }), plain);
  const { hands, armNotes } = drawHumanArms(plain);
  assert.equal(armNotes.length, 1);
  assert.equal(hands.length, 2);
  const [left, right] = hands;
  assert.notEqual(left!.told, right!.told);
  assert.deepEqual(left!.arm, right!.arm);
  assert.deepEqual(left!.digits.middle, right!.digits.middle);
  assert.notDeepEqual(left!.digits.index!.rows, right!.digits.index!.rows);
});

test("forearm length locates a supplied caliper but adds no read for a girth alone", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const read = (forearmLength: number, forearmBreadth?: number, forearmDepth?: number) => drawHumanArms.input(
    { ...body, forearmLength, forearmBreadth, forearmDepth },
    [{ own }], { arm: false, hand: false }, { left: {}, right: {} },
  );
  const length = body.forearmLength;
  assert.deepEqual(read(length), read(length + 5));
  assert.notDeepEqual(read(length, 75), read(length + 5, 75));
  assert.notDeepEqual(read(length, undefined, 65), read(length + 5, undefined, 65));
});

test("an arm drawing has no dependency on the hip or the foot", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const read = (change: number) => drawHumanArms.input(
    { ...body, hipCircumference: body.hipCircumference + change },
    [{ own: { ...own, get leftFoot(): never { return assert.fail("An arm read the foot"); } } }],
    { arm: false, hand: false }, { left: {}, right: {} },
  );
  assert.deepEqual(read(0), read(10));
});
