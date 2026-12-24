import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import { digestHumanSkin } from "./digestHumanSkin";

describe("digestHumanSkin", (): void => {
  const mesh: ReturnType<typeof createHumanSkinTubeMesh> = createHumanSkinTubeMesh();
  const frames: ReturnType<typeof createHumanSkinTubeFrames> = createHumanSkinTubeFrames();
  const options: IPrepareHumanSkinOptions = createHumanSkinTubeFace();

  test("keys every prepared input and ignores the observers", (): void => {
    const identity: string = digestHumanSkin(mesh, frames, options);
    assert.equal(
      digestHumanSkin(mesh, new Map([...frames].reverse()), {
        ...options,
        onStage: (): void => undefined,
        onSubStage: (): void => undefined,
        onContactProgress: (): void => undefined,
      }),
      identity,
    );
    assert.notEqual(
      digestHumanSkin(mesh, frames, { ...options, contact: false }),
      identity,
    );
    const moved: typeof mesh = { ...mesh, positions: [...mesh.positions] };
    moved.positions[0] = moved.positions[0]! + 1e-9;
    assert.notEqual(digestHumanSkin(moved, frames, options), identity);
  });

  test("refuses an argument that has no fixed form by its place", (): void => {
    const unknown: IPrepareHumanSkinOptions = Object.assign({ ...options }, { law: (): number => 1 });
    assert.throws(() => digestHumanSkin(mesh, frames, unknown), /at \/options\/law$/u);
  });
});
