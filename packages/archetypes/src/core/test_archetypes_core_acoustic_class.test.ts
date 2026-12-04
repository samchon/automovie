import {
  AutoMovieArchetypeAssembly,
  AutoMovieArchetypeBin,
  AutoMovieArchetypeSeat,
  type AutoMovieArchetype,
} from "../index";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { archetypeCaptureCatalog } from "../executable/internal/archetypeCaptureCatalog";
import { archetypeCarriage } from "../../../../test/src/features/internal/archetypeCarriage";

/**
 * Stock archetypes declare the class they sound as, so a production that stages
 * them gets material foley without declaring anything.
 *
 * Scenarios:
 *
 * 1. Every member of the capture catalogue, which holds every kind of its
 *    producers, declares an acoustic class.
 * 2. A composite producer declares the class of what a contact strikes: a dining
 *    chair is `wood` and a sofa `soft`.
 * 3. A homogeneous material gives the class itself: a plastic wheelie bin sounds
 *    as `plastic` and a steel dumpster as `metal`.
 * 4. An assembly sounds as its heaviest member.
 */
export function test_archetypes_core_acoustic_class(): void {
  const silent: string[] = [];
  for (const [name, subject] of Object.entries(archetypeCaptureCatalog()))
    for (const member of subject.members) {
      const archetype: AutoMovieArchetype = member.at(0).archetype;
      if (archetype.acoustic === undefined)
        silent.push(`${name}/${archetype.id}`);
    }
  TestValidator.equals(
    "every catalogued archetype declares a class",
    silent,
    [],
  );

  TestValidator.equals(
    "a composite seat declares what is struck",
    [
      AutoMovieArchetypeSeat.create({ kind: "dining" }).acoustic,
      AutoMovieArchetypeSeat.create({ kind: "sofa" }).acoustic,
    ],
    ["wood", "soft"],
  );
  TestValidator.equals(
    "a homogeneous body sounds as its material",
    [
      AutoMovieArchetypeBin.create({ kind: "wheelieBin" }).acoustic,
      AutoMovieArchetypeBin.create({ kind: "dumpster" }).acoustic,
    ],
    ["plastic", "metal"],
  );

  const members: archetypeCarriage.Members = archetypeCarriage.members(7);
  const heaviest: AutoMovieArchetype = Object.values(members)
    .map(
      (member: AutoMovieArchetypeAssembly.IMember): AutoMovieArchetype =>
        member.archetype,
    )
    .reduce(
      (
        best: AutoMovieArchetype,
        next: AutoMovieArchetype,
      ): AutoMovieArchetype =>
        next.properties.mass > best.properties.mass ? next : best,
    );
  TestValidator.equals(
    "an assembly sounds as its heaviest member",
    AutoMovieArchetypeAssembly.of("carriage", "railway carriage", members)
      .acoustic,
    heaviest.acoustic,
  );
}
