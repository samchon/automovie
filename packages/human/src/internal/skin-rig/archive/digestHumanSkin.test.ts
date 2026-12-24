import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanTubeConstruction } from "../../test/skin-rig/createHumanTubeConstruction";
import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "../IRegisteredHumanConstruction";
import { digestHumanSkin } from "./digestHumanSkin";

describe("digestHumanSkin", (): void => {
  const construction: IRegisteredHumanConstruction = createHumanTubeConstruction();
  const { mesh, frames, options }: typeof construction = construction;

  test("keys every prepared input and ignores the observers", (): void => {
    const identity: string = digestHumanSkin(construction);
    assert.equal(
      digestHumanSkin({
        ...construction,
        frames: new Map([...frames].reverse()),
        options: {
          ...options,
          onStage: (): void => undefined,
          onSubStage: (): void => undefined,
          onContactProgress: (): void => undefined,
        },
      }),
      identity,
    );
    assert.notEqual(digestHumanSkin({ ...construction, options: { ...options, contact: false } }), identity);
    const positions: number[] = Array.from(mesh.positions);
    positions[0] = positions[0]! + 1e-9;
    assert.notEqual(digestHumanSkin({ ...construction, mesh: { ...mesh, positions } }), identity);
  });

  test("refuses an argument that has no fixed form by its place", (): void => {
    const unknown: IPrepareHumanSkinOptions = Object.assign({ ...options }, { law: (): number => 1 });
    assert.throws(() => digestHumanSkin({ ...construction, options: unknown }), /at \/options\/law$/u);
  });
});
