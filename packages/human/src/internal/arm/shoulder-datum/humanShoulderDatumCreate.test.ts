import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanShoulderDatumCreate } from "./humanShoulderDatumCreate";

test.each(Object.entries(HUMAN_TEST_PEOPLE))("the shoulder joint of the %s lies under the shoulder and grows with the body", (_name, { params }): void => {
  const { measures, headJoints: { neck } } = humanBodyLawPrepareSources(params);
  const { shoulder, glenohumeral }: IHumanLimbRest.IShoulder = humanShoulderDatumCreate(measures, neck);
  assert.ok(nclose(2 * shoulder[2], measures.biacromialBreadth, 1e-9));
  assert.ok(glenohumeral[1] < shoulder[1], "below the acromion");
  assert.ok(0 < glenohumeral[2] && glenohumeral[2] < shoulder[2], "inside the acromion");

  const doubled = Object.fromEntries(Object.entries(measures).map(([name, value]): [string, unknown] =>
    [name, typeof value === "number" ? 2 * value : value])) as unknown as IAutoMovieHumanBodyMeasures;
  const large: IHumanLimbRest.IShoulder =
    humanShoulderDatumCreate(doubled, neck.map((v: number): number => 2 * v) as AutoMovieVector3Tuple);
  for (const axis of [0, 1, 2] as const) {
    assert.ok(nclose(large.shoulder[axis], 2 * shoulder[axis], 1e-9));
    assert.ok(nclose(large.glenohumeral[axis], 2 * glenohumeral[axis], 1e-9));
  }

  // Widening biacromialBreadth at fixed stature and acromialHeight preserves the
  // acromion-to-glenohumeral offset magnitude rather than dropping the humeral head further.
  const wider: IHumanLimbRest.IShoulder = humanShoulderDatumCreate(
    { ...measures, biacromialBreadth: measures.biacromialBreadth * 1.1 },
    neck,
  );
  const offset = ({ shoulder: a, glenohumeral: b }: IHumanLimbRest.IShoulder): number =>
    Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  assert.ok(nclose(offset(wider), offset({ shoulder, glenohumeral }), 1e-9));
});
