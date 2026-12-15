import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import { digestHumanSkin } from "./digestHumanSkin";

describe("digestHumanSkin", (): void => {
  const mesh: ReturnType<typeof createHumanSkinTubeMesh> = createHumanSkinTubeMesh();
  const frames: ReturnType<typeof createHumanSkinTubeFrames> = createHumanSkinTubeFrames();
  const options: IPrepareHumanSkinOptions = createHumanSkinTubeFace();

  /**
   * prepareHumanSkin reads `options.bodyRig` truthily, so a false flag and an
   * absent flag prepare the same skin and must share one identity, while a
   * true flag builds the driven body rig and must change it. Before the fix
   * the digest hashed the raw flag but gated the body-rig data tables on
   * `=== true`, so a false flag invalidated the cache and a truthy non-true
   * flag skipped the tables.
   */
  test("keys the body rig by its truthy preparation semantics", (): void => {
    const absent: string = digestHumanSkin(mesh, frames, options);
    assert.equal(
      digestHumanSkin(mesh, frames, { ...options, bodyRig: false }),
      absent,
    );
    assert.notEqual(
      digestHumanSkin(mesh, frames, { ...options, bodyRig: true }),
      absent,
    );
  });
});
