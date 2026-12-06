import type { IAutoMovieCompiledShotSource } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireModel } from "./requireModel";

// Only the shot id, models and nodes the pairing reads.
function shot(models: string[], nodes: [string, string][]): IAutoMovieCompiledShotSource {
  return {
    shot: { id: "shot" },
    models: models.map((id: string) => ({ id })),
    scene: { nodes: nodes.map(([id, model]: [string, string]) => ({ id, model })) },
  } as unknown as IAutoMovieCompiledShotSource;
}

describe("requireModel", (): void => {
  test("pairs a node with the compiled model it references", (): void => {
    const compiled: IAutoMovieCompiledShotSource = shot(["a", "b"], [["hero", "b"]]);
    const node = compiled.scene.nodes[0]!;
    const actor = requireModel(compiled, node);
    assert.equal(actor.compiled, compiled);
    assert.equal(actor.node, node);
    assert.equal(actor.model, compiled.models[1]);
  });

  test("refuses a node whose model is missing", (): void => {
    const compiled: IAutoMovieCompiledShotSource = shot(["a"], [["hero", "b"]]);
    assert.throws(
      () => requireModel(compiled, compiled.scene.nodes[0]!),
      /^Error: Actor "hero" references missing model "b" in shot "shot"\. Recompile corrected source\.$/,
    );
  });
});
