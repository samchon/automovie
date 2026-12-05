import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeFireRing, AutoMovieArchetypeUnits } from "../index";

test("A campground fire ring stands at its maker's size", (): void => {
  function ring(
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeFireRing.create> {
    return AutoMovieArchetypeFireRing.create({ kind: "campground" }, seed);
  }
  const inch: number = AutoMovieArchetypeUnits.INCH;
  function row(
    name: string,
    value: number,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return {
      name,
      minimum: value,
      maximum: value,
      source: "Belson FR-30-GNG",
      measure,
    };
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "diameter",
      30 * inch,
      (s: number): number =>
        archetypeExtent(ring(s), "z", ["plate0", "plate8"]).size,
    ),
    row(
      "height",
      8 * inch,
      (s: number): number => archetypeExtent(ring(s), "y").size,
    ),
    row(
      "mass",
      42 * AutoMovieArchetypeUnits.POUND,
      (s: number): number => ring(s).body.mass,
    ),
  ]);
  const made: ReturnType<typeof AutoMovieArchetypeFireRing.create> = ring(0);
  const wall: ReturnType<typeof archetypeExtent> = archetypeExtent(made, "z", [
    "plate0",
  ]);
  const rim: ReturnType<typeof made.affordance> = made.affordance("rim");
  const fire: ReturnType<typeof made.affordance> = made.affordance("fire");
  if (
    Math.abs(wall.size - (3 / 16) * inch) > 1e-9 ||
    Math.abs(rim.frame.translation.y - 8 * inch) > 1e-9 ||
    !(
      rim.frame.translation.z > wall.low && rim.frame.translation.z < wall.high
    ) ||
    Math.abs(fire.frame.translation.x) > 1e-12 ||
    Math.abs(fire.frame.translation.y) > 1e-12 ||
    Math.abs(fire.frame.translation.z) > 1e-12 ||
    Math.abs(archetypeExtent(made, "y").low) > 1e-9
  )
    findings.push("the ring's wall, rim, fire or footing is off");
  assert.deepEqual(findings, [], "the fire ring stays as its maker gives it");
});
