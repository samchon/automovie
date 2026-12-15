import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";
import { createHumanSkinArchiveHostBindings } from "./createHumanSkinArchiveHostBindings";

describe("createHumanSkinArchiveHostBindings", (): void => {
  test("forwards onPhase once per emitted stage in order and omits encodeOptions when no overrides are active", (): void => {
    const observed: string[] = [];
    const logged: string[] = [];
    const originalError: typeof console.error = console.error;
    console.error = (...args: unknown[]): void => {
      logged.push(args.map((item: unknown): string => String(item)).join(" "));
    };
    try {
      const host: IHumanSkinArchiveHost = {
        onPhase: (name: string): void => {
          observed.push(name);
        },
      };
      const bindings: ReturnType<typeof createHumanSkinArchiveHostBindings> =
        createHumanSkinArchiveHostBindings({}, host, undefined, 0);
      assert.strictEqual(bindings.encodeOptions, undefined);

      const stages: readonly string[] = [
        "construction",
        "realization",
        "pieces",
        "prepare",
        "encode",
      ];
      for (const stage of stages) bindings.phase(stage);
      assert.deepStrictEqual(observed, stages);
      assert.strictEqual(logged.length, stages.length);
      for (let i: number = 0; i < stages.length; ++i) {
        assert.ok(
          logged[i]!.startsWith("human.skin.stage "),
          `stage ${i} must preserve human.skin.stage prefix`,
        );
      }

      // Absence of host or onPhase must remain safe and emit the same stderr line.
      const hostless: ReturnType<typeof createHumanSkinArchiveHostBindings> =
        createHumanSkinArchiveHostBindings({}, undefined, undefined, 0);
      assert.strictEqual(hostless.encodeOptions, undefined);
      hostless.phase("encode");
      assert.strictEqual(logged.length, stages.length + 1);
    } finally {
      console.error = originalError;
    }
  });

  test("forwards host.digest, includeCoordinates, and onSubStage verbatim and snapshots spec against later mutation", (): void => {
    let digestCalls: number = 0;
    const digest: (payload: Uint8Array) => Uint8Array = (
      payload: Uint8Array,
    ): Uint8Array => {
      ++digestCalls;
      const out: Uint8Array = new Uint8Array(32);
      out[0] = payload.length & 0xff;
      return out;
    };
    const subStages: AutoMovieHumanPreparedSkin.ISubStageProfile[] = [];
    const onSubStage: (
      entry: AutoMovieHumanPreparedSkin.ISubStageProfile,
    ) => void = (entry: AutoMovieHumanPreparedSkin.ISubStageProfile): void => {
      subStages.push(entry);
    };

    // Digest-only host forwarding preserves exact callback identity without
    // injecting unset optional keys.
    const digestOnly: ReturnType<typeof createHumanSkinArchiveHostBindings> =
      createHumanSkinArchiveHostBindings({}, { digest }, undefined, 0);
    assert.ok(digestOnly.encodeOptions !== undefined);
    assert.strictEqual(digestOnly.encodeOptions.digest, digest);
    assert.strictEqual(
      "includeCoordinates" in digestOnly.encodeOptions,
      false,
    );
    assert.strictEqual("onSubStage" in digestOnly.encodeOptions, false);
    const sampleDigest: Uint8Array = digestOnly.encodeOptions.digest!(
      new Uint8Array([1, 2, 3]),
    );
    assert.strictEqual(digestCalls, 1);
    assert.strictEqual(sampleDigest.length, 32);
    assert.strictEqual(sampleDigest[0], 3);

    // Combined options stay isolated from later mutations to the input spec.
    const mutableSpec: { includeCoordinates?: boolean } = {
      includeCoordinates: false,
    };
    const combined: ReturnType<typeof createHumanSkinArchiveHostBindings> =
      createHumanSkinArchiveHostBindings(
        mutableSpec,
        { digest },
        onSubStage,
        0,
      );
    mutableSpec.includeCoordinates = true;
    assert.ok(combined.encodeOptions !== undefined);
    assert.strictEqual(combined.encodeOptions.includeCoordinates, false);
    assert.strictEqual(combined.encodeOptions.digest, digest);
    assert.strictEqual(combined.encodeOptions.onSubStage, onSubStage);
    assert.strictEqual(subStages.length, 0);
  });
});
