import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_floor_bounds(): void {
  const shape: IAutoMoviePhysicalShape = {
    id: "ball",
    material: "m",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    kind: "sphere",
    radius: 1,
  };
  const floor: IAutoMoviePhysicalSimulationInput.IInput["floorBounds"] = {
    min: { x: -2, z: -2 },
    max: { x: 2, z: 2 },
    thickness: 1,
  };
  const inside = AutoMovieEnginePhysics.prepareInPhysicalFloorBounds(
    shape,
    floor,
  );
  function at(x: number, z: number): IAutoMovieRigidTransform {
    return {
      position: { x, y: 0, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  assert.deepEqual(inside(at(0, 0)), true, "origin");
  assert.deepEqual(inside(at(1, 0)), true, "edge");
  assert.deepEqual(inside(at(1.5, 0)), false, "past x");
  assert.deepEqual(inside(at(0, -1.5)), false, "past z");
}
