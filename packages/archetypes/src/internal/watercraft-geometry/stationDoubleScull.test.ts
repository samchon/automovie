import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";
import type { DoubleScullBuilder } from "./DoubleScullBuilder";
import { stationDoubleScull } from "./stationDoubleScull";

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

/** The bow station, its seat centred at station 0.83. */
function shell(): Scull {
  const builder: DoubleScullBuilder = new AutoMovieArchetypeBuilder({
    id: "doubleScull",
    name: "double scull",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("doubleScull", AutoMovieArchetypeDoubleScull.UNITS, undefined),
  });
  stationDoubleScull(builder, "bow", 0.83, 2.9);
  return builder.build(1);
}

describe("stationDoubleScull", (): void => {
  test("slides the seat 0.48 m on rails toward the bow, the rower facing the stern", (): void => {
    const scull: Scull = shell();
    const slide: IAutoMovieAffordance = scull.affordance("bowSlide");
    assert.equal(slide.kind, "slider");
    nearVector(slide.frame.translation, 0, 0.115, 0.83);
    nearVector(AutoMovieArchetypeFrame.axis(slide.frame, "x"), 0, 0, 1);
    assert.equal(slide.travel, 0.48);
    assert.deepEqual(slide.parts, ["bow-seat"]);
    const seat: IAutoMovieAffordance = scull.affordance("bowSeat");
    nearVector(seat.frame.translation, 0, 0.16, 0.71);
    nearVector(AutoMovieArchetypeFrame.axis(seat.frame, "z"), 0, 0, -1);
    assert.equal(seat.rides, "bowSlide");
    assert.equal(seat.workingSeat, true);
    for (const side of [-1, 1]) nearVector(centre(scull, `bow-rail-${side}`), side * 0.105, 0.115, 1.07);
  });

  test("tilts both footplates 37 degrees toward the rower, 0.47 m sternward of the seat", (): void => {
    const scull: Scull = shell();
    const tilt: number = (37 * Math.PI) / 180;
    for (const [side, sign] of [["Left", -1], ["Right", 1]] satisfies ["Left" | "Right", number][]) {
      nearVector(centre(scull, `bow${side}-footplate`), sign * 0.067, -0.015, 0.36);
      const foot: IAutoMovieAffordance = scull.affordance(`bow${side}Foot`);
      nearVector(AutoMovieArchetypeFrame.axis(foot.frame, "y"), 0, Math.cos(tilt), Math.sin(tilt));
      near(foot.width, 0.11);
      near(foot.depth, 0.26);
    }
  });

  test("rigs a scull on each side, its lock 3.5 cm sternward of the seat", (): void => {
    const scull: Scull = shell();
    near(scull.affordance("bowLeftSweep").frame.translation.z, 0.795);
    near(scull.affordance("bowRightSweep").frame.translation.x, 0.795);
  });
});
