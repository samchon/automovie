import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";
import type { DoubleScullBuilder } from "./DoubleScullBuilder";
import { scullDoubleScull } from "./scullDoubleScull";

type Scull = ReturnType<DoubleScullBuilder["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function centre(scull: Scull, id: string): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = scull.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined && part.transform !== null, `${id} is placed`);
  return part.transform.translation;
}

/** The bow pair of 2.9 m sculls, their locks at station 0. */
function shell(): Scull {
  const builder: DoubleScullBuilder = new AutoMovieArchetypeBuilder({
    id: "doubleScull",
    name: "double scull",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("doubleScull", AutoMovieArchetypeDoubleScull.UNITS, undefined),
  });
  scullDoubleScull(builder, "bowLeft", 0, -1, 2.9);
  scullDoubleScull(builder, "bowRight", 0, 1, 2.9);
  return builder.build(1);
}

describe("scullDoubleScull", (): void => {
  test("sets the locks 0.795 m out, the left 0.17 m and the right 0.155 m over the 0.16 m seat", (): void => {
    const scull: Scull = shell();
    nearVector(scull.affordance("bowLeftSweep").frame.translation, -0.795, 0.33, 0);
    nearVector(scull.affordance("bowRightSweep").frame.translation, 0.795, 0.315, 0);
  });

  test("lays each scull square across the boat, 0.88 m inboard of the lock and the rest outboard", (): void => {
    const scull: Scull = shell();
    for (const [side, sign, y] of [["Left", -1, 0.33], ["Right", 1, 0.315]] satisfies ["Left" | "Right", number, number][]) {
      nearVector(scull.affordance(`bow${side}Handle`).frame.translation, sign * (0.795 - 0.88 + 0.0575), y, 0);
      nearVector(scull.affordance(`bow${side}BladeTip`).frame.translation, sign * (0.795 + 2.02), y, 0);
      nearVector(centre(scull, `bow${side}-blade`), sign * (0.795 + 2.02 - 0.22), y, 0);
      nearVector(AutoMovieArchetypeFrame.axis(scull.affordance(`bow${side}BladeTip`).frame, "y"), sign, 0, 0);
    }
  });

  test("sweeps 60 degrees in the lock and dips the loom, grip and blade from it", (): void => {
    const scull: Scull = shell();
    const sweep: IAutoMovieAffordance = scull.affordance("bowLeftSweep");
    assert.equal(sweep.kind, "wheel");
    assert.equal(sweep.travel, 60);
    const dip: IAutoMovieAffordance = scull.affordance("bowLeftDip");
    assert.equal(dip.kind, "hinge");
    assert.equal(dip.travel, 15);
    assert.equal(dip.reverse, 20);
    assert.equal(dip.rides, "bowLeftSweep");
    assert.deepEqual(dip.parts, ["bowLeft-grip", "bowLeft-shaft"]);
    const feather: IAutoMovieAffordance = scull.affordance("bowLeftFeather");
    assert.equal(feather.rides, "bowLeftDip");
    assert.equal(feather.travel, 90);
    assert.deepEqual(feather.parts, ["bowLeft-blade"]);
    nearVector(AutoMovieArchetypeFrame.axis(feather.frame, "y"), -1, 0, 0);
    assert.equal(scull.affordance("bowLeftHandle").rides, "bowLeftDip");
    assert.equal(scull.affordance("bowLeftBladeTip").rides, "bowLeftFeather");
  });
});
