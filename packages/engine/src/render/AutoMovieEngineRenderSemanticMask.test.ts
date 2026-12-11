import assert from "node:assert/strict";
import { throwsError } from "@automovie/config";
import type {
  IAutoMovieRenderSubject,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSemanticMaskError,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { modelsFixture } from "../internal/test/engine/modelsFixture";
import { sceneFixture } from "../internal/test/engine/sceneFixture";
import { AutoMovieEngineRenderSemanticMask } from "./AutoMovieEngineRenderSemanticMask";

/** The five-node tower scene with its box models. */
function subject(): IAutoMovieRenderSubject {
  return {
    scene: sceneFixture(),
    models: modelsFixture(),
  };
}

describe("AutoMovieEngineRenderSemanticMask", (): void => {
  /**
   * `deriveSemanticMask` gives every drawable of a render subject its own colour
   * under its own id, so a pixel can be read back as the thing it shows.
   *
   * Scenarios, on the tower scene of five nodes:
   *
   * 1. The mask is of protocol `automovie.semantic-mask.v2` on a black background.
   * 2. The mask has five entries in ascending id order and five distinct colours.
   * 3. The same subject gives the same digest; a scene of six nodes gives a mask of
   *    six entries and another digest.
   * 4. Two nodes of one id are two claimants of one semantic id and are refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the protocol and black background, ordered distinct entries, count and digest changes, and duplicate identity refusal.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the Engine semantic-mask owner with typed tower subjects and reads the generated records and digest, then submits a repeated node id.
   * @evidence contracts/development/testing.md#independent-expectations Five authored nodes and one added node determine the expected cardinalities. Entry order and color uniqueness are checked directly. Reusing the same id creates two ownership claims and must produce the indicated refusal.
   */
  test("deriveSemanticMask gives every drawable of a render subject its own colour under its own id, so a pixel can be read back as the thing it shows", (): void => {
    const mask: IAutoMovieSemanticMask =
      AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask(subject());
    assert.deepEqual([mask.protocol, mask.background], ["automovie.semantic-mask.v2", "#000000"], "protocol and background");
    const ids: string[] = mask.entries.map(
      (entry: IAutoMovieSemanticMaskEntry): string => entry.id,
    );
    assert.ok(ids.length === 5 &&
        ids.every(
          (id: string, index: number): boolean =>
            index === 0 || ids[index - 1]! < id,
        ) &&
        new Set(
          mask.entries.map((entry: IAutoMovieSemanticMaskEntry): string =>
            JSON.stringify(entry.color),
          ),
        ).size === 5, "five entries, sorted, each in its own colour");
    const grown: IAutoMovieSemanticMask =
      AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask({
        scene: sceneFixture({ extra: true }),
        models: modelsFixture(),
      });
    assert.ok(AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask(subject())
        .digest === mask.digest &&
        grown.entries.length === 6 &&
        grown.digest !== mask.digest, "a stable digest and a larger mask");
    assert.ok(throwsError(
        (): unknown =>
          AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask({
            scene: {
              ...sceneFixture(),
              nodes: [sceneFixture().nodes[0]!, sceneFixture().nodes[0]!],
            },
            models: modelsFixture(),
          }),
        "two claimants",
      ), "two claimants of one id");
  });

  test("serializes the same verified palette after its entries are reordered", (): void => {
    const mask: IAutoMovieSemanticMask =
      AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask(subject());
    const sidecar =
      AutoMovieEngineRenderSemanticMask.renderAutoMovieSemanticMaskSidecar({
        ...mask,
        entries: [...mask.entries].reverse(),
      });
    assert.ok(sidecar.success);
    assert.equal(sidecar.value, `${JSON.stringify(mask, null, 2)}\n`);
    const decoded: unknown = JSON.parse(sidecar.value);
    assert.deepEqual(
      AutoMovieEngineRenderSemanticMask.verifyAutoMovieSemanticMask(decoded),
      { success: true, value: mask },
    );
  });

  test("reports unsupported, malformed and tampered masks without emitting a sidecar", (): void => {
    const mask: IAutoMovieSemanticMask =
      AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask(subject());
    const [entry, ...remaining] = mask.entries;
    assert.ok(entry);
    const cases: readonly [
      input: unknown,
      kind: IAutoMovieSemanticMaskError["kind"],
      path: string,
    ][] = [
      [null, "invalid", "$input"],
      [
        { ...mask, version: 1, protocol: "automovie.semantic-mask.v1" },
        "unsupported",
        "$input.version",
      ],
      [
        { ...mask, protocol: "foreign.semantic-mask.v2" },
        "unsupported",
        "$input.protocol",
      ],
      [{ ...mask, entries: {} }, "invalid", "$input.entries"],
      [
        { ...mask, entries: [{ ...entry, extra: true }, ...remaining] },
        "invalid",
        "$input.entries[0]",
      ],
      [
        { ...mask, entries: [{ ...entry, nodes: [false] }, ...remaining] },
        "invalid",
        "$input.entries[0].nodes[0]",
      ],
      [
        { ...mask, entries: [{ ...entry, label: "altered label" }, ...remaining] },
        "digest-mismatch",
        "$input.digest",
      ],
    ];
    for (const [input, kind, path] of cases) {
      const result =
        AutoMovieEngineRenderSemanticMask.verifyAutoMovieSemanticMask(input);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(
        result.errors.map(
          (error: IAutoMovieSemanticMaskError): [string, string] => [
            error.kind,
            error.path,
          ],
        ),
        [[kind, path]],
      );
      assert.deepEqual(
        AutoMovieEngineRenderSemanticMask.renderAutoMovieSemanticMaskSidecar(
          input,
        ),
        result,
      );
    }
  });
});
