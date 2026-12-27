import { nclose } from "@automovie/config";
import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanShoulderDatumCreate } from "./humanShoulderDatumCreate";

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("the shoulder outline of the %s", (_name, { params }) => {
  const { measures } = humanBodyLawPrepareSources(params);
  const radius: number = measures.neckCircumference / (2 * Math.PI);
  test.each([
    ["an acromion inside the neck", radius],
    ["an acromion straight above the neck", 2 * radius],
  ] as const)("refuses %s", (_case, biacromialBreadth): void => {
    assert.throws(() => humanShoulderDatumCreate({ ...measures, biacromialBreadth }), /Shoulder.*neck/u);
  });

  test("a level and a sloping shoulder hold the joint equally far off", (): void => {
    const inset = (acromialHeight: number): number[] => {
      const { shoulder, glenohumeral } = humanShoulderDatumCreate({ ...measures, acromialHeight });
      return shoulder.map((value, i) => value - glenohumeral[i]!);
    };
    const level = inset(measures.sideNeckPointHeight);
    const low = inset(measures.sideNeckPointHeight - 30);
    for (const axis of [0, 1, 2]) assert.ok(nclose(level[axis]!, low[axis]!, 1e-11));
  });
});

test.each(Object.entries(HUMAN_TEST_PEOPLE))("the shoulder joint of the %s lies under the shoulder and grows with the body", (_name, { params }): void => {
  const { measures } = humanBodyLawPrepareSources(params);
  const { shoulder, glenohumeral }: IHumanLimbRest.IShoulder = humanShoulderDatumCreate(measures);
  assert.ok(nclose(2 * shoulder[2], measures.biacromialBreadth, 1e-9));
  assert.ok(glenohumeral[1] < shoulder[1], "below the acromion");
  assert.ok(0 < glenohumeral[2] && glenohumeral[2] < shoulder[2], "inside the acromion");

  const doubled = Object.fromEntries(Object.entries(measures).map(([name, value]): [string, unknown] =>
    [name, typeof value === "number" ? 2 * value : value])) as unknown as IAutoMovieHumanBodyMeasures;
  const large: IHumanLimbRest.IShoulder = humanShoulderDatumCreate(doubled);
  for (const axis of [0, 1, 2] as const) {
    assert.ok(nclose(large.shoulder[axis], 2 * shoulder[axis], 1e-9));
    assert.ok(nclose(large.glenohumeral[axis], 2 * glenohumeral[axis], 1e-9));
  }

  // Broader shoulders of the same stature have the same bones under them.
  const wider: IHumanLimbRest.IShoulder = humanShoulderDatumCreate({ ...measures, biacromialBreadth: measures.biacromialBreadth * 1.1 });
  for (const axis of [0, 1, 2] as const)
    assert.ok(nclose(wider.shoulder[axis] - wider.glenohumeral[axis], shoulder[axis] - glenohumeral[axis], 1e-9));
});
