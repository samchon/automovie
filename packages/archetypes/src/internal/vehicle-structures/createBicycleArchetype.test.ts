import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBicycle } from "../../vehicles/AutoMovieArchetypeBicycle";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createBicycleArchetype } from "./createBicycleArchetype";

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);
}

/** The head of the fork, read back from the grips it holds the bars under. */
function head(bicycle: ReturnType<typeof createBicycleArchetype>): IAutoMovieVector3 {
  const grip: IAutoMovieVector3 = bicycle.affordance("leftGrip").frame.translation;
  return {
    x: 0,
    y: grip.y - AutoMovieArchetypeBicycle.HEAD.drop,
    z: grip.z - AutoMovieArchetypeBicycle.HEAD.back,
  };
}

describe("createBicycleArchetype", (): void => {
  test("sets the front axle one fork offset ahead of the steering axis, on the wheel's radius", (): void => {
    for (const [headAngle, forkOffset] of [
      [71, 0.04],
      [72.5, 0.0475],
      [74, 0.055],
    ] as const) {
      const bicycle = createBicycleArchetype({ headAngle, forkOffset });
      const axle: IAutoMovieVector3 = bicycle.affordance("frontSpin").frame.translation;
      const top: IAutoMovieVector3 = head(bicycle);
      const radians: number = (headAngle * Math.PI) / 180;
      // The steering axis runs down and forward along (0, -sin, cos); the
      // axle's distance from it is the 2D cross product with that direction.
      const dy: number = axle.y - top.y;
      const dz: number = axle.z - top.z;
      near(dz * Math.sin(radians) + dy * Math.cos(radians), forkOffset, `${headAngle} offset`);
      near(axle.y, bicycle.affordance("rearSpin").frame.translation.y, `${headAngle} level axles`);
    }
  });

  test("lands every drawn frame's wheelbase within a road bicycle's 0.95 to 1.06 m", (): void => {
    for (let seed: number = 1; seed <= 24; ++seed) {
      const bicycle = createBicycleArchetype({}, seed);
      const wheelbase: number =
        bicycle.affordance("frontSpin").frame.translation.z -
        bicycle.affordance("rearSpin").frame.translation.z;
      assert.ok(wheelbase >= 0.95 && wheelbase <= 1.06, `seed ${seed}: ${wheelbase}`);
    }
  });

  test("moves the front axle forward with a slacker head or a longer offset", (): void => {
    const axle = (headAngle: number, forkOffset: number): number =>
      createBicycleArchetype({ headAngle, forkOffset }).affordance("frontSpin").frame.translation.z;
    assert.ok(axle(71, 0.045) > axle(74, 0.045));
    assert.ok(axle(72.5, 0.055) > axle(72.5, 0.04));
  });
});
