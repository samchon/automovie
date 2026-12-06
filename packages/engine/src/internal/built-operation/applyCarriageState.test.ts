import type { IAutoMovieBuiltElement, IAutoMovieConnectorCarriage, IAutoMovieConnectorState } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyCarriageState } from "./applyCarriageState";
import { travelDelta } from "./travelDelta";

const ELEMENTS = [{ id: "shaft" }, { id: "car" }] as IAutoMovieBuiltElement[];
const carriage = (id: string, element: string): IAutoMovieConnectorCarriage =>
  ({ id, element, motion: { kind: "prismatic", axis: { x: 0, y: 1, z: 0 }, min: 0, max: 6 } }) as IAutoMovieConnectorCarriage;

void test("writes each stated carriage's travel at its element's place", (): void => {
  const deltas: (number[] | undefined)[] = [];
  const carriages: IAutoMovieConnectorCarriage[] = [carriage("car", "car"), carriage("idle", "shaft"), carriage("lost", "ghost")];
  const state = {
    id: "up",
    drive: "still",
    carriages: [
      { carriage: "car", value: 3, serves: "level-1" },
      { carriage: "lost", value: 1, serves: null },
    ],
  } as IAutoMovieConnectorState;
  applyCarriageState(ELEMENTS, carriages, state, deltas);
  assert.equal(deltas.length, 2);
  assert.equal(deltas[0], undefined);
  assert.deepEqual(deltas[1], travelDelta(carriages[0]!.motion, 3));
});
