import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanArmRootChordsParams } from "./IHumanArmRootChordsParams";
import type { IHumanArmRootChordsResult } from "./IHumanArmRootChordsResult";
import type { IHumanPhaseWindowParams } from "./IHumanPhaseWindowParams";
import { buildHumanArmRootChords } from "./buildHumanArmRootChords";
import { humanArmRootPhaseWindow } from "./humanArmRootPhaseWindow";
import { prepareHumanArmJoin } from "./prepareHumanArmJoin";

const TURN: number = 2 * Math.PI;

function syntheticParams(
  overrides?: Partial<IHumanArmRootChordsParams>,
): IHumanArmRootChordsParams {
  return {
    baseChordsMm: [10, 12, 16, 14, 12, 10, 8, 10],
    sampleCount: 32,
    foldWindow: {
      centreRad: TURN - 0.3,
      reachRad: 0.5,
      falloffRad: 0.25,
    },
    returnWindow: {
      centreRad: 0.4,
      reachRad: 0.6,
      falloffRad: 0.3,
    },
    armFoldAttenuation: 0.2,
    armReturnAttenuation: 0.15,
    trunkFoldExpansion: 0.4,
    ...overrides,
  };
}

describe("prepareHumanArmJoin", () => {
  test("inherits the active band resolution and checks the selected profile", () => {
    const root: Parameters<typeof prepareHumanArmJoin>[0] = {
      layer: 1,
      columns: 64,
      rows: 8,
      chords: syntheticParams({ sampleCount: 12 }),
      foldFill: { stationShare: 0, phase: 0, radiusMm: 5 },
    };
    const join: ReturnType<typeof prepareHumanArmJoin> =
      prepareHumanArmJoin(root, { columns: 32, rows: 4 });
    assert.equal(join.columns, 32);
    assert.equal(join.rows, 4);
    assert.equal(join.chords.length, 12);
    assert.equal(join.hostChords.length, 12);
    assert.ok(join.hostChords[0]! > join.chords[0]!);
    assert.equal(root.columns, 64);
    for (const layer of [0, -1, Infinity, NaN])
      assert.throws(() => prepareHumanArmJoin({ ...root, layer }), /layer/);
    assert.throws(
      () => prepareHumanArmJoin(root, { columns: 32, rows: 2.5 }),
      /dimensions/,
    );
    assert.throws(
      () => prepareHumanArmJoin({
        ...root,
        foldFill: { ...root.foldFill, stationShare: 1.01 },
      }),
      /fold fill/,
    );
    assert.throws(
      () => prepareHumanArmJoin({
        ...root,
        chords: syntheticParams({ trunkFoldExpansion: Infinity }),
      }),
      /arm chord/,
    );
    assert.throws(
      () => prepareHumanArmJoin({
        ...root,
        chords: syntheticParams({ sampleCount: 0x1_0000_0000 }),
      }),
      /array capacity/,
    );
  });
});

describe("humanArmRootPhaseWindow", () => {
  test("is 2pi-periodic, symmetric about centreRad, saturated on plateau, and zero outside reachRad", () => {
    const window: IHumanPhaseWindowParams = {
      centreRad: TURN - 0.2,
      reachRad: 0.6,
      falloffRad: 0.3,
    };
    // Exact plateau at centre and across 2pi wraparound.
    assert.strictEqual(humanArmRootPhaseWindow(window.centreRad, window), 1);
    assert.strictEqual(
      humanArmRootPhaseWindow(window.centreRad - TURN, window),
      1,
    );
    assert.strictEqual(
      humanArmRootPhaseWindow(window.centreRad + 2 * TURN, window),
      1,
    );
    // Inside plateau: distance 0.2 <= reach - falloff = 0.3 => 1.
    assert.strictEqual(
      humanArmRootPhaseWindow(window.centreRad + 0.2, window),
      1,
    );
    assert.strictEqual(
      humanArmRootPhaseWindow(window.centreRad - 0.2, window),
      1,
    );
    // Exact midpoint of falloff ramp: distance = 0.45 => t = 0.5 => quintic S(0.5) = 0.5.
    assert.ok(
      nclose(
        humanArmRootPhaseWindow(window.centreRad + 0.45, window),
        0.5,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        humanArmRootPhaseWindow(window.centreRad - 0.45, window),
        0.5,
        1e-12,
      ),
    );
    // Outside support: distance >= 0.6 => 0 (within floating-point wraparound tolerance).
    assert.ok(
      nclose(
        humanArmRootPhaseWindow(window.centreRad + 0.6, window),
        0,
        1e-12,
      ),
    );
    assert.strictEqual(
      humanArmRootPhaseWindow(window.centreRad + Math.PI, window),
      0,
    );
  });

  test("has vanishing first derivative at support and plateau boundaries", () => {
    const window: IHumanPhaseWindowParams = {
      centreRad: 1.0,
      reachRad: 0.8,
      falloffRad: 0.4,
    };
    const eps: number = 1e-5;
    // Near outer boundary d = 0.8: quintic S(t) = 10 t^3 + O(t^4) so S(eps/falloff)/eps = 10 eps^2 / falloff^3 ~ 1.56e-8.
    const nearOuter: number = humanArmRootPhaseWindow(
      window.centreRad + window.reachRad - eps,
      window,
    );
    assert.ok(nearOuter / eps < 1e-7);
    // Near plateau boundary d = 0.4: 1 - S(1 - t) = O(t^3).
    const nearInner: number =
      1 -
      humanArmRootPhaseWindow(
        window.centreRad + (window.reachRad - window.falloffRad) + eps,
        window,
      );
    assert.ok(nearInner / eps < 1e-7);
  });
});

describe("buildHumanArmRootChords", () => {
  test("recovers exact constant chord when base chords are uniform and modulations vanish", () => {
    const result: IHumanArmRootChordsResult = buildHumanArmRootChords(
      syntheticParams({
        baseChordsMm: [15, 15, 15, 15, 15, 15],
        sampleCount: 24,
        armFoldAttenuation: 0,
        armReturnAttenuation: 0,
        trunkFoldExpansion: 0,
      }),
    );
    assert.strictEqual(result.chords.length, 24);
    assert.strictEqual(result.hostChords.length, 24);
    for (let k: number = 0; k < 24; ++k) {
      assert.ok(nclose(result.chords[k]!, 15, 1e-12));
      assert.ok(nclose(result.hostChords[k]!, 15, 1e-12));
    }
  });

  test("enforces arm attenuation <= base <= trunk expansion and exact positive homogeneity", () => {
    const base: IHumanArmRootChordsParams = syntheticParams({
      baseChordsMm: [10, 10, 10, 10, 10, 10],
      sampleCount: 36,
    });
    const realized: IHumanArmRootChordsResult = buildHumanArmRootChords(base);
    let sawAttenuated: boolean = false;
    let sawExpanded: boolean = false;
    for (let k: number = 0; k < realized.chords.length; ++k) {
      const arm: number = realized.chords[k]!;
      const trunk: number = realized.hostChords[k]!;
      assert.ok(arm > 0 && trunk > 0);
      assert.ok(arm <= 10 + 1e-12);
      assert.ok(trunk >= 10 - 1e-12);
      assert.ok(trunk >= arm - 1e-12);
      if (arm < 10 - 1e-6) sawAttenuated = true;
      if (trunk > 10 + 1e-6) sawExpanded = true;
    }
    assert.ok(sawAttenuated && sawExpanded);

    // Positive homogeneity: scaling baseChordsMm by lambda scales both outputs by lambda.
    const lambda: number = 1.75;
    const scaled: IHumanArmRootChordsResult = buildHumanArmRootChords(
      syntheticParams({
        baseChordsMm: base.baseChordsMm.map((c: number): number => c * lambda),
        sampleCount: base.sampleCount,
      }),
    );
    for (let k: number = 0; k < realized.chords.length; ++k) {
      assert.ok(nclose(scaled.chords[k]!, lambda * realized.chords[k]!, 1e-12));
      assert.ok(
        nclose(scaled.hostChords[k]!, lambda * realized.hostChords[k]!, 1e-12),
      );
    }
  });

  test("refuses invalid sample counts, non-positive chords, invalid modulation bounds, or invalid windows", () => {
    assert.ok(
      throwsError(
        () => buildHumanArmRootChords(syntheticParams({ sampleCount: 3 })),
        "sampleCount",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanArmRootChords(syntheticParams({ baseChordsMm: [10, 12] })),
        "at least 3",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanArmRootChords(
            syntheticParams({ baseChordsMm: [10, 0, 12, 14] }),
          ),
        "strictly positive",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanArmRootChords(
            syntheticParams({ armFoldAttenuation: 1.0 }),
          ),
        "armFoldAttenuation",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanArmRootChords(
            syntheticParams({ armReturnAttenuation: -0.1 }),
          ),
        "armReturnAttenuation",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanArmRootChords(
            syntheticParams({ trunkFoldExpansion: -0.05 }),
          ),
        "trunkFoldExpansion",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanArmRootPhaseWindow(0, {
            centreRad: 0,
            reachRad: 0,
            falloffRad: 0.2,
          }),
        "reachRad",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanArmRootPhaseWindow(0, {
            centreRad: 0,
            reachRad: 0.5,
            falloffRad: 0,
          }),
        "falloffRad",
      ),
    );
  });
});
