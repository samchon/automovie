import type { IAutoMovieBuiltEnvironment, IAutoMovieMovablePanel, IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyMatrix } from "./applyMatrix";
import { restingFrame } from "./restingFrame";

const place = (x: number, y: number, z: number): IAutoMovieTransform => ({
  translation: { x, y, z },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
});
const ENVIRONMENT = {
  id: "house",
  elements: [
    { id: "root", parent: null, transform: place(1, 0, 0) },
    { id: "leaf", parent: "root", transform: place(0, 2, 0) },
  ],
} as unknown as IAutoMovieBuiltEnvironment;
// The staged root frame differs from its rest frame, so the parent read is visible.
const STAGED: number[][] = [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1]];
const panel = (element: string): IAutoMovieMovablePanel => ({ id: "p", element }) as IAutoMovieMovablePanel;

void test("puts a panel's rest frame under its parent's staged frame", (): void => {
  assert.deepEqual(applyMatrix(restingFrame(ENVIRONMENT, STAGED, panel("leaf")), { x: 0, y: 0, z: 0 }), { x: 5, y: 2, z: 0 });
  assert.deepEqual(applyMatrix(restingFrame(ENVIRONMENT, STAGED, panel("root")), { x: 0, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
});

void test("refuses a panel whose element is undeclared", (): void => {
  assert.throws(() => restingFrame(ENVIRONMENT, STAGED, panel("ghost")), /built environment "house" has no element "ghost" for panel "p"/);
});
