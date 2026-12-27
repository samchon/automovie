import assert from "node:assert/strict";

import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import { test } from "vitest";

import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { garmentWearer } from "./garmentWearer";
import { poseGarmentWearer } from "./poseGarmentWearer";

test("fitting reports admission and placed skin strain once, with no placement for an empty stance", (): void => {
  const source: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  let placements: number = 0;
  const instances: IAutoMovieHumanSkinInstance[] = [];
  const skin: IAutoMovieHumanPreparedSkin = {
    ...source,
    instantiate(): IAutoMovieHumanSkinInstance {
      const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(skin, () => ({
        project(_bones, out): AutoMovieGeometryImplicitSkinning.IMiss | undefined {
          ++placements;
          out.set(source.bodyMesh.positions);
          return placements === 1 ? { load: 0.25, stretched: false, leaned: false, flat: 0 } : undefined;
        },
        skin(): never { throw new Error("The wearer needs the placed skin."); },
      }));
      instances.push(instance);
      return instance;
    },
  };
  const binding = garmentWearer(skin);
  assert.ok(binding.success);
  assert.ok(poseGarmentWearer(skin, [], binding).success);
  assert.equal(instances.length, 0);
  const coordinate = { of: "leftUpperLeg", axis: "abduction" } as const;
  const result = poseGarmentWearer(skin, [{ coordinate, value: 1000 }], binding);
  assert.ok(result.success);
  assert.equal(placements, 1);
  assert.ok(instances[0]!.disposed);
  assert.ok(result.warnings);
  assert.ok(result.warnings[0]?.reason.includes("leftUpperLeg"));
  assert.deepEqual(result.warnings.slice(1).map(({ path }) => path), ["$skin.body"]);
  assert.match(result.warnings[1]!.reason, /25\.0 percent/u);
  const next = poseGarmentWearer(skin, [{ coordinate, value: 10 }], binding);
  assert.ok(next.success);
  assert.deepEqual(next.warnings ?? [], []);
  assert.equal(placements, 2);
  assert.ok(instances[1]!.disposed);
});
