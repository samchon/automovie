import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeTent } from "../index";

test("A relief family tent stands at UNHCR's specified size", (): void => {
  function tent(
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeTent.create> {
    return AutoMovieArchetypeTent.create({ kind: "reliefFamily" }, seed);
  }
  function row(
    name: string,
    minimum: number,
    maximum: number,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return {
      name,
      minimum,
      maximum,
      source: "UNHCR Family Tent eco-design",
      measure,
    };
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "width",
      4,
      4,
      (s: number): number => archetypeExtent(tent(s), "x", ["walls"]).size,
    ),
    row(
      "ridge",
      4,
      4,
      (s: number): number => archetypeExtent(tent(s), "z", ["walls"]).size,
    ),
    row(
      "wall",
      1.25,
      1.4,
      (s: number): number => archetypeExtent(tent(s), "y", ["walls"]).size,
    ),
    row(
      "base",
      6.6,
      6.6,
      (s: number): number => archetypeExtent(tent(s), "z").size,
    ),
    row("mass", 49, 53, (s: number): number => tent(s).body.mass),
  ]);
  for (const seed of [0, 1, 2]) {
    const made: ReturnType<typeof AutoMovieArchetypeTent.create> = tent(seed);
    const top: number = archetypeExtent(made, "y").high;
    for (const [id, z, width, height] of [
      ["frontDoor", 3.3, 1.3, 1.4],
      ["backDoor", -3.3, 1.3, 1.4],
      ["frontInnerDoor", 2, 1, 1.75],
      ["backInnerDoor", -2, 1, 1.75],
    ] as const) {
      const door: ReturnType<typeof made.affordance> = made.affordance(id);
      if (
        Math.abs(door.frame.translation.z - z) > 1e-9 ||
        Math.abs(door.frame.translation.y) > 1e-12 ||
        Math.abs(door.width! - width) > 1e-12 ||
        Math.abs(door.height! - height) > 1e-12
      )
        findings.push(`tent@${seed}: ${id} is off its size or place`);
    }
    if (
      Math.abs(top - 2.2) > 4 * AutoMovieArchetypeTent.SLAB ||
      Math.abs(archetypeExtent(made, "y").low) > 1e-9
    )
      findings.push(`tent@${seed}: its ridge or footing is off`);
  }
  assert.deepEqual(findings, [], "the relief tent stays as UNHCR specifies it");
});
