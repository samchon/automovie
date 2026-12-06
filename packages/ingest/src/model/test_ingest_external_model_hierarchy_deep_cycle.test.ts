import type { IAutoMovieExternalModelInspection } from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { createExternalModelHierarchyChain } from "../../../../tooling/test-runner/src/support/ingest/model-hierarchy/createExternalModelHierarchyChain";
import { inspectExternalModelHierarchyFixture } from "../../../../tooling/test-runner/src/support/ingest/model-hierarchy/inspectExternalModelHierarchyFixture";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { test12ValuesClose } from "../../../../tooling/test-runner/src/support/engine/test12ValuesClose";

/**
 * The common forest rejects a closing edge in the original 16,384-node chain before any motion normalization. The complete resident ingress remains the real consumer; no private function, shortened large fixture or alternate admission configuration substitutes for its cycle diagnostic.
 *
 * Scenarios:
 * 1. A two-node adjacent acyclic declaration is accepted through the same profile.
 * 2. Adding the original closing edge from node zero to node 16,383 refuses with the exact parent-cycle cause before motion inventory is returned.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs model admission on a 16,384-node cyclic declaration and requires the parent-cycle diagnostic; recursion overflow or accepting the cycle fails.
 * @evidence contracts/development/testing.md#independent-expectations Node zero's authored child edge to the final node closes the descending child chain, so the expected cycle is independent of the forest walker.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 2 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A two-node adjacent acyclic declaration is accepted through the same profile.).
 */
export function test_ingest_external_model_hierarchy_deep_cycle(): void {
  const accepted: IAutoMovieExternalModelInspection =
    inspectExternalModelHierarchyFixture(
      createExternalModelHierarchyChain(2),
      "gltf-motion-v1",
    );
  TestValidator.predicate(
    "adjacent acyclic forest is admitted",
    test12ValuesClose(
      {
        nodes: accepted.motion?.nodes.length,
        parent: accepted.motion?.nodes[0]?.parent,
        root: accepted.motion?.nodes[1]?.parent,
      },
      { nodes: 2, parent: "node_1", root: null },
    ),
  );
  const fixture: ReturnType<typeof createExternalModelHierarchyChain> =
    createExternalModelHierarchyChain(16_384);

  fixture.document.nodes[0]!.children = [16_383];
  fixture.document.scenes = undefined;
  TestValidator.predicate(
    "deep motion cycle retains its cause",
    throwsError(
      (): IAutoMovieExternalModelInspection =>
        inspectExternalModelHierarchyFixture(fixture, "gltf-motion-v1"),
      "nodes[0] belongs to a parent cycle.",
    ),
  );
}
