import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment, IAutoMovieOpeningClearance, IAutoMovieStageSetPiece } from "@automovie/interface";

import { builtOpeningTestPartition } from "../test/engine/builtOpeningTestPartition";

import { environmentOpeningClearance } from "./environmentOpeningClearance";

// The fixture's "panel" model is a centred 0.4 x 0.6 x 0.2 box.
const piece = (node: string, model: string, x: number, y: number, z: number): IAutoMovieStageSetPiece => ({
  node,
  model,
  position: { x, y, z },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
});

void test("reports exact turns for pieces a leaf meets and bounds for a vertical slide", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const findings: IAutoMovieOpeningClearance[] = environmentOpeningClearance({
    set: [
      piece("stage/crate", "panel", 1.5, 1, -0.5),
      piece("stage/box", "panel", 6.5, 1.5, 0),
      piece("vestibule/door-leaf", "panel", 1.5, 1, -0.5),
      piece("stage/ghost", "missing", 1.5, 1, -0.5),
    ],
    models: environment.models,
    buildings: [environment],
  });
  assert.deepEqual(
    findings.map(({ building, opening, panel, node, basis }): string[] => [building, opening, panel, node, basis]),
    [
      ["vestibule", "door", "outer", "stage/crate", "exact"],
      ["vestibule", "hatch", "slat", "stage/box", "bounds"],
    ],
  );
  assert.ok(Math.abs(findings[0]!.blockedAt! - Math.atan2(0.4, 0.7)) < 1e-9);
  assert.equal(findings[1]!.blockedAt, null);
});

void test("reports nothing without pieces", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  assert.deepEqual(environmentOpeningClearance({ set: [], models: environment.models, buildings: [environment] }), []);
});

void test("reports the same findings whatever the set and building order", (): void => {
  const vestibule: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  const annex: IAutoMovieBuiltEnvironment = { ...builtOpeningTestPartition(), id: "annex" };
  const set: IAutoMovieStageSetPiece[] = [
    piece("stage/crate", "panel", 1.5, 1, -0.5),
    piece("stage/box", "panel", 6.5, 1.5, 0),
    piece("vestibule/door-leaf", "panel", 1.5, 1, -0.5),
    piece("annex/door-leaf", "panel", 6.5, 1.5, 0),
  ];
  const findings: IAutoMovieOpeningClearance[] = environmentOpeningClearance({
    set,
    models: vestibule.models,
    buildings: [vestibule, annex],
  });
  assert.ok(findings.length > 0);
  assert.ok(findings.every(({ building, node }): boolean => !node.startsWith(`${building}/`)));
  assert.deepEqual(
    environmentOpeningClearance({ set: [...set].reverse(), models: vestibule.models, buildings: [annex, vestibule] }),
    findings,
  );
});
