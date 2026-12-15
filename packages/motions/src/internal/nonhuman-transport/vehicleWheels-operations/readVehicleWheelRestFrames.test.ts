import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieEntity, IAutoMovieVector3 } from "@automovie/interface";


import { readVehicleWheelRestFrames } from "./readVehicleWheelRestFrames";

test("returns articulated rest frames in the sheet's order after resolving parents", () => {
  const one: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const entity: IAutoMovieEntity<"wheel" | "body" | "axle"> = {
    id: "three-link-wheel",
    profile: null,
    rig: {
      id: "three-link-wheel-rig",
      bones: [
        {
          bone: "wheel",
          parent: "axle",
          rest: {
            translation: { x: 1, y: 0, z: 2 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: one,
          },
          joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
        },
        {
          bone: "body",
          parent: null,
          rest: {
            translation: { x: 3, y: 2, z: 1 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: one,
          },
          joint: { type: "fixed" },
        },
        {
          bone: "axle",
          parent: "body",
          rest: {
            translation: { x: 0, y: -1, z: 1 },
            rotation: { x: 0, y: 1, z: 0, w: 0 },
            scale: one,
          },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };

  // The axle is at (3,1,2). Its Y half-turn flips the wheel's X and Z offsets.
  const frames = readVehicleWheelRestFrames(entity);
  assert.deepEqual(frames.map(({ translation }) => translation), [
    { x: 2, y: 1, z: 0 },
    { x: 3, y: 2, z: 1 },
    { x: 3, y: 1, z: 2 },
  ]);
  assert.equal(Math.abs(frames[0]!.rotation.y), 1);
  const axle = readVehicleWheelRestFrames(entity, ["axle"]);
  assert.deepEqual(axle, [undefined, frames[1], frames[2]]);
  assert.deepEqual(readVehicleWheelRestFrames(entity, []), []);
});
