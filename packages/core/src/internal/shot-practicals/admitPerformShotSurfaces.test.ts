import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePerformShotProps, IAutoMovieSceneNode } from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { admitPerformShotSurfaces } from "./admitPerformShotSurfaces";

const nodes = [{ id: "tv", model: null }] as unknown as IAutoMovieSceneNode[];

describe("admitPerformShotSurfaces", (): void => {
  test("no surfaces, graphics or fonts admit an empty record", (): void => {
    const out = new AutoMovieCoreViolationCollector();
    assert.deepEqual(admitPerformShotSurfaces({}, nodes, 2, out), {});
    assert.deepEqual(out.items, []);
  });

  test("any fault admits nothing", (): void => {
    const out = new AutoMovieCoreViolationCollector();
    const props = {
      practicalSurfaces: [{ node: "ghost", part: "screen", keys: [{ time: 0, material: "on" }] }],
    } as unknown as Pick<IAutoMoviePerformShotProps, "practicalSurfaces" | "surfaceGraphics" | "models" | "fonts">;
    assert.deepEqual(admitPerformShotSurfaces(props, nodes, 2, out), {});
    assert.ok(out.items.length > 0);
  });
});
