import { AutoMovieEngineResolve } from "@automovie/engine";
import {
  IAutoMovieScene,
  type IAutoMovieModel,
  type IAutoMovieNode,
  type IAutoMoviePropSpec,
  type IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createDoorPropSpec } from "../../../../tooling/test-runner/src/support/engine/createDoorPropSpec";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * With either registry supplied, each placement must resolve in the model/prop
 * union without contradictory ownership. Omitting both registries permits
 * placement-only lowering.
 *
 * Scenarios:
 *
 * 1. A mixed scene resolves: the door through `props`, the actor through `models`
 *    and both subtrees lower into one graph (the positive twin).
 * 2. An id in both registries throws naming the contradiction.
 * 3. With only `props` supplied, a placement missing from the union throws: the
 *    union rule, not a silent partial lowering.
 * 4. Both registries omitted → placements-only lowering, no throw (the legacy
 *    twin).
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls sceneToNodes with model/prop registries and observes accepted placement/articulation lowering plus refusal of contradictory or missing registry joins.
 * @evidence contracts/development/testing.md#independent-expectations Authored placement.model identifies exactly one source registry, so a duplicate resolution contradicts ownership and an unresolved required reference cannot supply a subtree; expected names come from the existing door fixture.
 * @evidence contracts/development/common.md#meaningful-documentation A mixed prop and model scene resolves both registries. Overlapping IDs and missing references refuse, while omitting both registries preserves placements-only lowering.
 */
export function test_resolve_scene_prop_guards(): void {
  const door: IAutoMoviePropSpec = createDoorPropSpec();
  const hero: IAutoMovieModel = { ...createModel(), id: "hero" };

  const mixed: IAutoMovieNode[] = AutoMovieEngineResolve.sceneToNodes({
    scene: scene([
      ["frontDoor", "door"],
      ["knight", "hero"],
    ]),
    props: { door },
    models: { hero },
  });
  TestValidator.equals(
    "a mixed scene lowers both subtrees into one graph",
    namedFacts([
      [
        "mixedSomeNode",
        (): boolean =>
          mixed.some(
            (node: IAutoMovieNode): boolean => node.id === "frontDoor/hinge",
          ),
      ],
      [
        "mixedSomeNode2",
        (): boolean =>
          mixed.some(
            (node: IAutoMovieNode): boolean => node.id === "knight/hips",
          ),
      ],
    ]),
    { mixedSomeNode: true, mixedSomeNode2: true },
  );

  TestValidator.predicate(
    "an id in both registries throws the contradiction",
    throwsError(
      (): IAutoMovieNode[] =>
        AutoMovieEngineResolve.sceneToNodes({
          scene: scene([["frontDoor", "door"]]),
          props: { door },
          models: { door: { ...createModel(null), id: "door" } },
        }),
      ["BOTH", "door", "frontDoor"],
    ),
  );

  TestValidator.predicate(
    "a placement outside the union throws",
    throwsError(
      (): IAutoMovieNode[] =>
        AutoMovieEngineResolve.sceneToNodes({
          scene: scene([
            ["frontDoor", "door"],
            ["knight", "hero"],
          ]),
          props: { door },
        }),
      ["hero", "knight", "scene-pg"],
    ),
  );

  TestValidator.equals(
    "both registries omitted lowers placements only",
    AutoMovieEngineResolve.sceneToNodes({
      scene: scene([["frontDoor", "door"]]),
    }).length,
    1,
  );
}

function scene(
  placements: ReadonlyArray<readonly [string, string]>,
): IAutoMovieScene {
  return {
    id: "scene-pg",
    name: null,
    nodes: placements.map(
      ([id, model]: readonly [string, string]): {
        id: string;
        model: string;
        transform: IAutoMovieTransform;
        motion: null;
        pose: null;
      } => ({
        id,
        model,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        motion: null,
        pose: null,
      }),
    ),
    cameras: [],
    lights: [],
  };
}
