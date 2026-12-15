import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { prepareStageNodeClaim } from "./prepareStageNodeClaim";

describe("prepareStageNodeClaim", (): void => {
  /**
   * Staged node ids share one namespace within a staging operation.
   *
   * Scenarios:
   *
   * 1. A camera repeating an actor's id is refused at the camera field. A distinct
   *    case-sensitive id is admitted.
   * 2. A new namespace starts empty, independently of the first operation.
   */
  test("Staged node ids share one namespace within a staging operation", (): void => {
    const out: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    const claim: ReturnType<typeof prepareStageNodeClaim> =
      prepareStageNodeClaim(out);
    claim("Chair", "$input.actors[0].node");
    claim("chair", "$input.set[0].node");
    claim("Chair", "$input.cameras[0].node");
    prepareStageNodeClaim(out)("Chair", "$input.actors[0].node");
    assert.deepEqual(out.items.map(({ kind, path, value }) => [kind, path, value]), [["type", "$input.cameras[0].node", "Chair"]], "only a repeat in the same namespace yields a finding");
  });
});
