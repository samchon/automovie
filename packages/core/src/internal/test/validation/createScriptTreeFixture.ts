import type { AutoMovieCoreProductionValidation } from "../../../validation/AutoMovieCoreProductionValidation";
import { createScriptTree } from "../engine/createScriptTree";
import { treeBeats } from "./treeBeats";

/** Return an independent five-kind tree, matching flat header and two flat beats. */
export function createScriptTreeFixture(): Parameters<
  typeof AutoMovieCoreProductionValidation.validateScriptTree
>[0] {
  return {
    tree: createScriptTree(),
    beats: treeBeats(),
    logline: "A hunter becomes the hunted.",
    theme: "reversal",
  };
}
