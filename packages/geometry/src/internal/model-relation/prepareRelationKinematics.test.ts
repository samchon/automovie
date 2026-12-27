import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILinePose } from "../model-lines/ILinePose";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { prepareRelationKinematics } from "./prepareRelationKinematics";

/** Two hinges on one base, and the states of which the poses were made. */
function prepare() {
  const joint = (id: string) => ({
    id, parent: null, rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    axes: [{ unit: "deg", direction: { x: 1, y: 0, z: 0 }, range: [-30, 30] }],
  });
  const posed: IAutoMovieModelReader.IState[] = [];
  const { poseOf } = prepareRelationKinematics(
    { joints: [joint("left"), joint("right")] } as unknown as IModelRecord,
    (given) => ({ left: [0], right: [0], ...given }),
    (state) => {
      posed.push(state);
      return { state } as unknown as ILinePose;
    },
  );
  return { poseOf, posed };
}

/** At rest, stated in two ways, with one hinge turned and with both. */
const STATES: readonly IAutoMovieModelReader.IState[] = [
  {}, { left: [0], right: [0] }, { left: [30] }, { left: [-30] }, { right: [30] }, { left: [30], right: [30] },
];

test("a rest and a turn of one hinge are posed once, however often and in whatever words they are asked", (): void => {
  const { poseOf, posed } = prepare();
  for (let time: number = 0; time < 4; ++time) for (const state of STATES.slice(0, 5)) poseOf(state);
  assert.deepEqual(posed, [
    { left: [0], right: [0] }, { left: [30], right: [0] }, { left: [-30], right: [0] }, { left: [0], right: [30] },
  ]);
});

test("the order of the states changes no pose", (): void => {
  const { kept, fresh } = readEveryOrder(() => prepare().poseOf, STATES);
  assert.deepEqual(kept, fresh);
});
