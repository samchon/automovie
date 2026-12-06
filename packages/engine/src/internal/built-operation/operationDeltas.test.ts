import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { operationDeltas } from "./operationDeltas";

// A frame and a sliding leaf whose panel travels along +x by the state value.
const ENVIRONMENT = {
  elements: [{ id: "frame" }, { id: "leaf" }],
  openings: [
    {
      id: "door",
      operation: {
        panels: [
          {
            id: "slide",
            element: "leaf",
            width: 1,
            height: 2,
            motion: { kind: "prismatic", axis: { x: 2, y: 0, z: 0 }, min: 0, max: 1 },
          },
        ],
        states: [
          { id: "closed", panels: [{ panel: "slide", value: 0 }] },
          { id: "open", panels: [{ panel: "slide", value: 0.5 }] },
        ],
        state: "open",
      },
    },
    { id: "arch" },
  ],
  connectors: [],
} as unknown as IAutoMovieBuiltEnvironment;

function slid(x: number): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
}

void test("displaces an operated opening's panel element by its current state", (): void => {
  const deltas = operationDeltas(ENVIRONMENT, undefined);
  assert.equal(deltas.length, 2);
  assert.equal(deltas[0], undefined);
  assert.deepEqual(deltas[1], slid(0.5));
});

void test("reads a named state or a per-member selection instead of the current one", (): void => {
  assert.deepEqual(operationDeltas(ENVIRONMENT, "closed")[1], slid(0));
  assert.deepEqual(
    operationDeltas(ENVIRONMENT, (member): string | null => (member.id === "door" ? "closed" : null))[1],
    slid(0),
  );
});

void test("leaves the panel at rest when the selection names no state", (): void => {
  assert.deepEqual(operationDeltas(ENVIRONMENT, "missing"), []);
  assert.deepEqual(operationDeltas(ENVIRONMENT, (): null => null), []);
});
