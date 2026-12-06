import { AutoMovieEngineProp } from "@automovie/engine";
import {
  IAutoMovieConstraintViolation,
  IAutoMovieModelPart,
  IAutoMovieNode,
  IAutoMoviePropSpec,
  type IAutoMovieForgedProp,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createDoorPropSpec } from "../../../../tooling/test-runner/src/support/engine/createDoorPropSpec";
import { createSkeleton } from "../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";

/**
 * ForgeProp's gates report every contract breach with a field-located path for
 * the correction round, and, unlike bindProfile's first-throw, the missing
 * boneMap mappings are reported all at once.
 *
 * Scenarios:
 *
 * 1. A model id differing from the node breaks the staging join.
 * 2. An imported origin violates the generated-prop contract.
 * 3. A model with a skeleton is an actor, not a prop: rejected toward forgeCast.
 * 4. An invalid model (zero-extent part) surfaces validateModel's violation
 *    remapped under `$input.model`.
 * 5. Empty articulation nodes violate.
 * 6. A duplicated joint node id violates at the duplicate's path.
 * 7. A parent naming an undeclared node violates.
 * 8. A cyclic parent chain violates.
 * 9. A binding targeting a different profile id violates.
 * 10. A boneMap value naming an undeclared node violates.
 * 11. Both unmapped profile keys are listed in one round (pivot and mirror).
 * 12. Inherited constructor/toString/**proto** properties do not supply a semantic
 *     mapping; an explicit own mapping of the same spelling passes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the owner paths for model, articulation and binding defects, with inherited and explicit mapping controls.
 * @evidence contracts/development/testing.md#behavioral-verification The test changes a known forge spec one fault at a time and calls the real prop gate. It checks complete findings, missing mapping coverage and a valid explicit binding for inherited-name spellings.
 * @evidence contracts/development/testing.md#independent-expectations Authored IDs and parent edges determine model joins and graph faults independently. Both pivot and mirror are unmapped in the collection case, so both addresses must appear. Only own explicit keys identify a mapping even when their spelling exists on a prototype.
 */
export function test_engine_film_forge_prop_gates(): void {
  for (const key of ["constructor", "toString", "__proto__"]) {
    const spec: IAutoMoviePropSpec = createDoorPropSpec();
    if (spec.articulation === null)
      throw new Error("Door fixture must articulate");
    spec.articulation.profile.drivers = [];
    spec.articulation.profile.limits = [
      {
        channel: { kind: "node", node: key, path: "rotation" },
        min: null,
        max: null,
      },
    ];
    spec.articulation.binding.boneMap = {};
    const inherited: IAutoMovieForgedProp = AutoMovieEngineProp.forgeProp(spec);
    TestValidator.predicate(
      `inherited semantic key ${key} is not a binding`,
      inherited.success === false &&
        inherited.violations.some(
          (item: IAutoMovieConstraintViolation): boolean =>
            item.path === "$input.articulation.binding.boneMap" &&
            item.expected.includes(`references "${key}"`) &&
            item.expected.includes("does not map it"),
        ),
    );
    spec.articulation.binding.boneMap = { [key]: "hinge" };
    TestValidator.equals(
      `own semantic key ${key} maps the declared hinge`,
      AutoMovieEngineProp.forgeProp(spec).success,
      true,
    );
  }
  const wrongId: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      model: { ...s.model, id: "other" },
    }),
  );
  TestValidator.predicate(
    "model id must equal node",
    hasViolation(wrongId, "type", "$input.model.id"),
  );

  const importedOrigin: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      model: { ...s.model, origin: "imported" },
    }),
  );
  TestValidator.predicate(
    "imported origin violates",
    hasViolation(importedOrigin, "type", "$input.model.origin"),
  );

  const withSkeleton: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      model: { ...s.model, skeleton: createSkeleton() },
    }),
  );
  TestValidator.predicate(
    "a skeleton makes it an actor, not a prop",
    hasViolation(withSkeleton, "type", "$input.model.skeleton"),
  );

  const badPart: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      model: {
        ...s.model,
        parts: s.model.parts.map(
          (p: IAutoMovieModelPart): IAutoMovieModelPart => ({
            ...p,
            geometry: {
              type: "primitive",
              shape: { type: "box", width: 0, height: 1, depth: 1 },
            },
          }),
        ),
      },
    }),
  );
  TestValidator.predicate(
    "validateModel violations remap under $input.model",
    hasViolation(badPart, "range", "$input.model.parts[0]"),
  );

  const noNodes: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: { ...s.articulation!, nodes: [] },
    }),
  );
  TestValidator.predicate(
    "empty articulation nodes violate",
    hasViolation(noNodes, "type", "$input.articulation.nodes"),
  );

  const dupNode: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        nodes: [...s.articulation!.nodes, s.articulation!.nodes[1]!],
      },
    }),
  );
  TestValidator.predicate(
    "duplicate joint node id violates",
    hasViolation(dupNode, "type", ".nodes[3].id"),
  );

  const badParent: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        nodes: s.articulation!.nodes.map(
          (n: IAutoMovieNode, i: number): IAutoMovieNode =>
            i === 1 ? { ...n, parent: "ghost" } : n,
        ),
      },
    }),
  );
  TestValidator.predicate(
    "undeclared parent violates",
    hasViolation(badParent, "type", ".nodes[1].parent"),
  );

  const cyclic: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        nodes: s.articulation!.nodes.map(
          (n: IAutoMovieNode, i: number): IAutoMovieNode =>
            i === 0 ? { ...n, parent: "hinge" } : n,
        ),
      },
    }),
  );
  TestValidator.predicate(
    "cyclic parent chain violates",
    hasViolation(cyclic, "type", ".parent"),
  );

  const bindingMismatch: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        binding: { ...s.articulation!.binding, profile: "other-profile" },
      },
    }),
  );
  TestValidator.predicate(
    "binding profile mismatch violates",
    hasViolation(bindingMismatch, "type", ".binding.profile"),
  );

  const unknownMapped: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        binding: {
          ...s.articulation!.binding,
          boneMap: { pivot: "ghost", mirror: "" },
        },
      },
    }),
  );
  TestValidator.predicate(
    "boneMap to an undeclared node violates",
    hasViolation(unknownMapped, "type", 'boneMap["pivot"]'),
  );

  const unmapped: IAutoMovieForgedProp = broken(
    (s: IAutoMoviePropSpec): IAutoMoviePropSpec => ({
      ...s,
      articulation: {
        ...s.articulation!,
        binding: { ...s.articulation!.binding, boneMap: {} },
      },
    }),
  );
  TestValidator.equals(
    "both unmapped profile keys listed at once",
    unmapped.success === false
      ? unmapped.violations.filter(
          (v: IAutoMovieConstraintViolation): boolean =>
            v.expected.includes("does not map it"),
        ).length
      : 0,
    2,
  );
}

/**
 * Forge a fresh door after the caller applies its authored mutation.
 *
 * The owning test supplies authored bad identities, graph edges, mappings and
 * extents and asserts located refusals; this adapter derives no expected
 * findings.
 */
function broken(
  mutate: (spec: IAutoMoviePropSpec) => IAutoMoviePropSpec,
): ReturnType<typeof AutoMovieEngineProp.forgeProp> {
  return AutoMovieEngineProp.forgeProp(mutate(createDoorPropSpec()));
}
