import { AutoMovieEngineProp } from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieConstraintViolation,
  IAutoMoviePropRelation,
  IAutoMoviePropRelationTarget,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
  IAutoMovieValidation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createFilmPropPlacementIdentityCases } from "../../../../tooling/test-runner/src/support/engine/createFilmPropPlacementIdentityCases";
import { createFilmPropPlacementScenario } from "../../../../tooling/test-runner/src/support/engine/createFilmPropPlacementScenario";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { sconce } from "../../../../tooling/test-runner/src/support/engine/propPlacementFixtures/sconce";

/**
 * Every original identity refusal retains its full addressed field and adjacent
 * physical contract.
 *
 * Scenarios:
 *
 * 1. Locate duplicate and ambiguous prop, staging and environment identities,
 *    failed forging and missing or mismatched staged joins.
 * 2. Refuse unsupported relation/target combinations and dangling environment,
 *    space, element, boundary, opening and surface references.
 * 3. Distinguish self-support, missing hosts or affordances, and wrong stack-top,
 *    socket or hook kinds.
 * 4. Refuse a building relation or supporting prop in a different environment from
 *    the occupied space.
 * 5. Distinguish NUL-containing target field tuples for both building and
 *    prop-affordance references while still refusing an exact repeated tuple.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify duplicate and dangling identities, invalid relation and affordance types, cross-environment joins and exact versus colliding tuple keys.
 * @evidence contracts/development/testing.md#behavioral-verification The test validates the supplied placement variants and observes full addressed findings. It separately submits distinct NUL-containing reference tuples and an exact repeated tuple.
 * @evidence contracts/development/testing.md#independent-expectations Literal authored IDs and their environment namespaces determine all joins. The selected support affordance has a specific kind. A tuple compares its components, so only repeating the tuple itself duplicates the relationship.
 */
export function test_engine_film_prop_placement_identity(): void {
  const scenario: {
    validate: (
      props?: IAutoMoviePropSpec[],
      set?: IAutoMovieStageSetPiece[],
      builtEnvironments?: IAutoMovieBuiltEnvironment[],
    ) => IAutoMovieValidation;
    violated: (
      mutate: (
        props: IAutoMoviePropSpec[],
        set: IAutoMovieStageSetPiece[],
        environments: IAutoMovieBuiltEnvironment[],
      ) => void,
      path: string,
      message?: string,
    ) => boolean;
    tolerated: (
      mutate: (
        props: IAutoMoviePropSpec[],
        set: IAutoMovieStageSetPiece[],
        environments: IAutoMovieBuiltEnvironment[],
      ) => void,
    ) => boolean;
    TABLE: number;
    LAMP: number;
    SCONCE: number;
    CHARGER: number;
    PENDANT: number;
    CHIME: number;
    CABINET: number;
    DOOR: number;
    CRATE: number;
    SCULPTURE: number;
  } = createFilmPropPlacementScenario();
  TestValidator.equals(
    "identity and relation citation failures are located",
    namedFacts(createFilmPropPlacementIdentityCases(scenario)),
    {
      duplicateProp: true,
      ambiguousSupportingProp: true,
      duplicateSet: true,
      duplicateEnvironment: true,
      ambiguousEnvironment: true,
      forgeFailure: true,
      missingStagedPiece: true,
      stagedModelMismatch: true,
      unacceptedTargetKind: true,
      unacceptedPropAffordanceTarget: true,
      unacceptedSupportTargetKind: true,
      missingEnvironment: true,
      missingSpace: true,
      missingElement: true,
      missingBoundary: true,
      missingOpening: true,
      missingSurface: true,
      crossEnvironmentRelation: true,
      selfSupport: true,
      missingSupportingProp: true,
      missingAffordance: true,
      wrongAffordanceKindForSupport: true,
      wrongAffordanceKindForAttachment: true,
      wrongAffordanceKindForSuspension: true,
      supportingPropInAnotherEnvironment: true,
    },
  );
  const separatorPairs: ReadonlyArray<IAutoMoviePropRelationTarget[]> = [
    [
      { kind: "element", environment: "a\0b", element: "c" },
      { kind: "element", environment: "a", element: "b\0c" },
    ],
    [
      { kind: "prop-affordance", prop: "a\0b", affordance: "c" },
      { kind: "prop-affordance", prop: "a", affordance: "b\0c" },
    ],
  ];
  for (const targets of separatorPairs) {
    const prop: IAutoMoviePropSpec = sconce();
    const relations: IAutoMoviePropRelation[] = targets.map(
      (target: IAutoMoviePropRelationTarget): IAutoMoviePropRelation => ({
        kind: "attached",
        target,
      }),
    );
    prop.placement!.relations = relations;
    const distinct: IAutoMovieValidation = AutoMovieEngineProp.validatePropPlacements(
      {
        props: [prop],
        set: [],
        builtEnvironments: [],
      },
    );
    if (distinct.success) throw new Error("unresolved targets must fail");
    TestValidator.equals(
      `${targets[0].kind} distinct fields retain identity`,
      distinct.violations.filter(
        (item: IAutoMovieConstraintViolation): boolean =>
          item.expected.includes("declared twice for the same target"),
      ).length,
      0,
    );
    relations.push(relations[0]!);
    const repeated: IAutoMovieValidation = AutoMovieEngineProp.validatePropPlacements(
      {
        props: [prop],
        set: [],
        builtEnvironments: [],
      },
    );
    if (repeated.success) throw new Error("repeated target must fail");
    TestValidator.equals(
      `${targets[0].kind} exact duplicate is addressed`,
      repeated.violations
        .filter((item: IAutoMovieConstraintViolation): boolean =>
          item.expected.includes("declared twice for the same target"),
        )
        .map((item: IAutoMovieConstraintViolation): string => item.path),
      ["$input.props[0].placement.relations[2]"],
    );
  }
}
