import type { IAutoMovieBuiltElement, IAutoMovieMovablePanel, IAutoMovieOperationState } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyPanelState } from "./applyPanelState";
import { travelDelta } from "./travelDelta";

const ELEMENTS = [{ id: "frame" }, { id: "leaf" }] as IAutoMovieBuiltElement[];
const panel = (id: string, element: string): IAutoMovieMovablePanel =>
  ({ id, element, width: 1, height: 2, motion: { kind: "prismatic", axis: { x: 1, y: 0, z: 0 }, min: 0, max: 1 } }) as IAutoMovieMovablePanel;

void test("writes each stated panel's travel at its element's place", (): void => {
  const deltas: (number[] | undefined)[] = [];
  const panels: IAutoMovieMovablePanel[] = [panel("p", "leaf"), panel("q", "frame"), panel("r", "ghost")];
  const state = { id: "open", panels: [{ panel: "p", value: 0.5 }, { panel: "r", value: 1 }] } as IAutoMovieOperationState;
  applyPanelState(ELEMENTS, panels, state, deltas);
  assert.equal(deltas.length, 2);
  assert.equal(deltas[0], undefined);
  assert.deepEqual(deltas[1], travelDelta(panels[0]!.motion, 0.5));
});
