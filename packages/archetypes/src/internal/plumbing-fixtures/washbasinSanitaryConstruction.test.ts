import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeTap } from "../../architecture/AutoMovieArchetypeTap";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";
import { washbasinSanitaryConstruction } from "./washbasinSanitaryConstruction";

// A 0.6 m by 0.5 m basin 0.2 m deep with its rim at 0.85 m and a 0.3 m deep
// bowl: the mixer stands in the 0.2 m deck strip's middle, 0.05 m off the wall.
const DRAWN: SanitaryConstructionDrawn = {
  rim: 0.85,
  width: 0.6,
  depth: 0.5,
  basinDepth: 0.2,
  bowlDepth: 0.3,
  bowlWidth: 0.45,
  tapOutlet: 0.1,
  tapHeight: 0.15,
  tapReach: 0.12,
};

describe("washbasinSanitaryConstruction", (): void => {
  test("hangs the basin block under its rim on a pedestal a third of its width across", (): void => {
    const basin = built();
    box(basin.parts, "basin", [0.6, 0.2, 0.5], { x: 0, y: 0.75, z: 0.25 });
    cylinder(basin.parts, "pedestal", 0.1, 0.65, { x: 0, y: 0.325, z: 0.25 });
    cylinder(basin.parts, "tap-body", 0.02, 0.15, { x: 0, y: 0.925, z: 0.05 });
    cylinder(basin.parts, "tap-spout", AutoMovieArchetypeTap.SPOUT / 2, 0.12, {
      x: 0,
      y: 0.95 + AutoMovieArchetypeTap.SPOUT / 2,
      z: 0.11,
    });
    box(basin.parts, "tap-lever", [0.015, 0.012, 0.09], { x: 0, y: 1.006, z: 0.05 });
  });

  test("turns the mixer's lever 50 degrees each way and lifts it 39 degrees in its turned plane", (): void => {
    const basin = built();
    near(basin.affordance("rim").frame.translation, { x: 0, y: 0.85, z: 0.5 });
    const bowl = basin.affordance("bowl");
    near(bowl.frame.translation, { x: 0, y: 0.85, z: 0.25 });
    assert.deepEqual([bowl.width, bowl.depth], [0.45, 0.3]);
    const tap = basin.affordance("tap");
    near(tap.frame.translation, { x: 0, y: 1, z: 0.05 });
    assert.deepEqual([tap.travel, tap.reverse], [50, 50]);
    const lift = basin.affordance("lift");
    assert.equal(lift.travel, 39);
    assert.deepEqual(lift.parts, ["tap-lever"]);
    assert.equal(lift.rides, "tap");
    near(basin.affordance("spout").frame.translation, { x: 0, y: 0.95, z: 0.17 });
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSanitary.Dimension> = new AutoMovieArchetypeDrawSession(
    "sanitary",
    AutoMovieArchetypeSanitary.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "ceramic", name: "washbasin", draw });
  washbasinSanitaryConstruction(builder, DRAWN);
  return builder.build(20);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: readonly [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  [width, height, depth].forEach((got: number, axis: number): void =>
    assert.ok(Math.abs(got - (sides[axis] ?? NaN)) <= 1e-12, `${id}: ${got}, ${sides[axis]} expected`),
  );
  near(part.transform?.translation, centre);
}

function cylinder(parts: readonly IAutoMovieModelPart[], id: string, radius: number, height: number, centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder", id);
  assert.ok(Math.abs(part.geometry.shape.radius - radius) <= 1e-12, id);
  assert.ok(Math.abs(part.geometry.shape.height - height) <= 1e-12, id);
  near(part.transform?.translation, centre);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
