import { AutoMovieEngineStory } from "@automovie/engine";
import type { IAutoMovieScriptNode } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createScriptTree } from "../../../../tooling/test-runner/src/support/engine/createScriptTree";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * The refinement-graph walkers of the feedback cascade: scriptAncestors returns
 * the chain a located violation climbs, and beatNodeOf is the flat-beat →
 * graph-node join a beat-scoped consumer locates itself with. Walkers serve
 * validated trees but refuse silent drops on malformed input (the bindProfile
 * precedent): a cascade that stopped short would misdirect the correction.
 *
 * Scenarios:
 *
 * 1. A deep chain walks nearest-first to the root, excluding the node itself: beat
 *    `b1` under group/scene/act/intent yields exactly `["grp", "scene1",
 *    "act1", "root"]`.
 * 2. The root itself has no ancestors: an empty chain, not a throw.
 * 3. An unknown node id throws (refusal, not an empty answer).
 * 4. A dangling parent mid-walk throws.
 * 5. A cyclic parent chain throws instead of looping forever.
 * 6. BeatNodeOf finds the claiming beat node, and returns null for an unclaimed
 *    beat, a null tree, and an undefined tree alike.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the exact nearest-first ancestry, root, malformed parent chains and explicitly unclaimed and absent beat trees.
 * @evidence contracts/development/testing.md#behavioral-verification The test traverses the authored graph through scriptAncestors and beatNodeOf and compares ordered identities and refusals against supplied structural variants.
 * @evidence contracts/development/testing.md#independent-expectations Known parent links place grp, scene1, act1 and root above b1. The root has no parent, and a missing or cyclic link cannot complete a valid chain. Only a graph node that explicitly claims the beat provides its address.
 */
export function test_engine_film_script_graph(): void {
  const tree: IAutoMovieScriptNode[] = createScriptTree();
  TestValidator.equals(
    "deep chain walks nearest-first to the root",
    AutoMovieEngineStory.scriptAncestors(tree, "b1"),
    ["grp", "scene1", "act1", "root"],
  );
  TestValidator.equals(
    "the root has no ancestors",
    AutoMovieEngineStory.scriptAncestors(tree, "root"),
    [],
  );
  TestValidator.predicate(
    "unknown node id throws",
    throwsError(
      (): string[] => AutoMovieEngineStory.scriptAncestors(tree, "ghost"),
      "is not in the",
    ),
  );
  TestValidator.predicate(
    "dangling parent mid-walk throws",
    throwsError(
      (): string[] =>
        AutoMovieEngineStory.scriptAncestors(
          tree.map((node: IAutoMovieScriptNode): IAutoMovieScriptNode =>
            node.id === "scene1" ? { ...node, parent: "ghost" } : node,
          ),
          "b1",
        ),
      'parent "ghost" is not in the',
    ),
  );
  TestValidator.predicate(
    "cyclic parent chain throws",
    throwsError(
      (): string[] =>
        AutoMovieEngineStory.scriptAncestors(
          tree.map((node: IAutoMovieScriptNode): IAutoMovieScriptNode =>
            node.id === "root" ? { ...node, parent: "grp" } : node,
          ),
          "b1",
        ),
      "cyclic",
    ),
  );

  TestValidator.equals(
    "beatNodeOf finds the claiming node",
    AutoMovieEngineStory.beatNodeOf(tree, "beat-2"),
    "b2",
  );
  TestValidator.equals(
    "unclaimed beat yields null",
    AutoMovieEngineStory.beatNodeOf(tree, "beat-99"),
    null,
  );
  TestValidator.equals(
    "null tree yields null",
    AutoMovieEngineStory.beatNodeOf(null, "beat-1"),
    null,
  );
  TestValidator.equals(
    "undefined tree yields null",
    AutoMovieEngineStory.beatNodeOf(undefined, "beat-1"),
    null,
  );
}
