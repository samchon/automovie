import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeStationery } from "../index";

test("sizes the clipboard and folded map and places their pinch frames", (): void => {
  function make(
    kind: "clipboard" | "map",
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeStationery.create> {
    return AutoMovieArchetypeStationery.create({ kind }, seed);
  }
  const findings: string[] = archetypeBandSweep(
    (
      [
        [
          "clipboard",
          "Esselte 56055 and 604037",
          0.232,
          0.349,
          0.003,
          [0.168, 0.19],
        ],
        ["map", "Michelin folded map", 0.11, 0.25, 0.007, [0.089, 0.09]],
      ] as const
    ).flatMap(
      ([
        kind,
        source,
        width,
        length,
        thickness,
        mass,
      ]): archetypeBandSweep.IRow[] => [
        {
          name: `${kind} width`,
          minimum: width,
          maximum: width,
          source,
          measure: (s: number): number =>
            archetypeExtent(make(kind, s), "x").size,
        },
        {
          name: `${kind} length`,
          minimum: length,
          maximum: length,
          source,
          measure: (s: number): number =>
            archetypeExtent(make(kind, s), "z").size,
        },
        {
          name: `${kind} thickness`,
          minimum: thickness,
          maximum: thickness,
          source,
          measure: (s: number): number =>
            make(kind, s).affordance("grip").aperture!,
        },
        {
          name: `${kind} mass`,
          minimum: mass[0],
          maximum: mass[1],
          source,
          measure: (s: number): number => make(kind, s).body.mass,
        },
      ],
    ),
  );
  for (const seed of [0, 1, 2])
    for (const kind of ["clipboard", "map"] as const) {
      const slab: ReturnType<typeof AutoMovieArchetypeStationery.create> = make(
        kind,
        seed,
      );
      const grip: ReturnType<typeof slab.affordance> = slab.affordance("grip");
      const face: ReturnType<typeof slab.affordance> = slab.affordance("face");
      if (
        Math.abs(grip.frame.translation.z - archetypeExtent(slab, "z").high) >
          1e-9 ||
        Math.abs(grip.aperture! - archetypeExtent(slab, "y").size) > 1e-9 ||
        Math.abs(grip.length! - archetypeExtent(slab, "x").size) > 1e-9 ||
        Math.abs(face.frame.translation.y - archetypeExtent(slab, "y").high) >
          1e-9 ||
        Math.abs(archetypeExtent(slab, "y").low) > 1e-12
      )
        findings.push(
          `${kind}@${seed}: the grip, the face or its resting is off`,
        );
    }
  assert.deepEqual(findings, [], "the clipboard and the map stay as published");
});
