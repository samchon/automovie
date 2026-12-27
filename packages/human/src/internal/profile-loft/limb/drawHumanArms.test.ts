import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanArms } from "./drawHumanArms";

test("two different finger tapes share one shoulder and keep their own digits", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const read = (measures: Parameters<typeof drawHumanArms.input>[0]) => drawHumanArms.input(measures, [{ own }, { own }], { arm: false, hand: true },
    { left: { indexFingerGirth: 56 }, right: { indexFingerGirth: 62 } });
  const plain = read(body);
  assert.equal(plain.shoulders, false);
  // The back tape asks for shoulder rows from the same arm used for both hands.
  const input = read({ ...body, acrossBackShoulderWidth: 410 });
  assert.deepEqual(input, { ...plain, shoulders: true });
  const { hands, shoulders, armNotes } = drawHumanArms(input);
  assert.equal(armNotes.length, 1);
  assert.equal(shoulders.length, 1);
  assert.equal(hands.length, 2);
  const [left, right] = hands;
  assert.notEqual(left!.told, right!.told);
  assert.deepEqual(left!.arm, right!.arm);
  assert.deepEqual(left!.digits.middle, right!.digits.middle);
  assert.notDeepEqual(left!.digits.index!.rows, right!.digits.index!.rows);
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
