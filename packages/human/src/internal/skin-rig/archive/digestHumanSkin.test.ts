import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanTubeConstruction } from "../../test/skin-rig/createHumanTubeConstruction";
import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "../IRegisteredHumanConstruction";
import { digestHumanSkin } from "./digestHumanSkin";

describe("digestHumanSkin", (): void => {
  const construction: IRegisteredHumanConstruction = createHumanTubeConstruction();
  const { mesh, frames, options }: typeof construction = construction;

  test("a different direction or parent order changes the binding identity", () => {
    const key = (path: Int32Array): string => {
      const source = { ...mesh, net: { rims: {}, splits: [path] } };
      return digestHumanSkin({ ...construction, mesh: source });
    };
    assert.notEqual(key(Int32Array.of(0, 1, 2)), key(Int32Array.of(2, 1, 0)));
    assert.notEqual(key(Int32Array.of(0, 1, 2)), digestHumanSkin(construction));
  });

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
