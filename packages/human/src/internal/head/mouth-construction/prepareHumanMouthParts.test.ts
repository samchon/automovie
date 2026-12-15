import { AutoMovieCoreConstruction } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanMouthCreate } from "../mouth/humanMouthCreate";
import type { IHumanMouthPiece } from "./IHumanMouthPiece";
import type { IHumanMouthPreparationOptions } from "./IHumanMouthPreparationOptions";
import { humanMouthParts } from "./humanMouthParts";
import { prepareHumanMouthParts } from "./prepareHumanMouthParts";

/** Generic synthetic adult mouth inputs (no specimen constants). */
function syntheticMouthInputs(): IAutoMovieHumanMouthConstruction.IInputs {
  return {
    stomion: 0,
    width: 25,
    upper: 8,
    lower: 10,
    gap: 0,
    subnasale: 20,
    menton: [65, -45],
    cervical: [40, -45],
    sex: 0,
    gonion: 0,
    jaw: [-90, 20],
    contact: (u: number): number => -1.5 * u * u,
    front: (y: number, z: number): number => 90 - (z * z) / 60 - (y * y) / 200,
  };
}

describe("prepareHumanMouthParts LOD options", (): void => {
  test("reduces dental-arch and tongue vertex counts deterministically while preserving piece separation and zero diagnostics", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(
      syntheticMouthInputs(),
    ).mouth;
    const parts: IAutoMovieViewPart[] = humanMouthParts(mouth, 0.5);
    const lodOptions: IHumanMouthPreparationOptions = {
      collarColumns: 24,
      collarRows: 4,
      crownGrid: {
        stationChord: 0.00025,
        minStationStep: 0.001,
        maxStationStep: 0.003,
        phases: 24,
      },
      gumGrid: {
        stationChord: 0.0003,
        minStationStep: 0.0015,
        maxStationStep: 0.005,
        phases: 32,
      },
      tongueGrid: {
        stationChord: 0.0003,
        minStationStep: 0.0015,
        maxStationStep: 0.004,
        phases: 40,
      },
    };

    const reference: IHumanMouthPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
    ).assemble();
    const lodA: IHumanMouthPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();
    const lodB: IHumanMouthPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();

    assert.deepEqual(
      lodA.map((p: IHumanMouthPiece): string => p.name),
      reference.map((p: IHumanMouthPiece): string => p.name),
    );
    for (let i: number = 0; i < lodA.length; ++i) {
      assert.deepEqual(lodA[i]!.diagnostics, []);
      assert.ok(lodA[i]!.positions.length > 0);
      assert.ok(lodA[i]!.indices.length > 0);
      assert.ok(
        lodA[i]!.positions.length < reference[i]!.positions.length,
        `expected ${lodA[i]!.name} LOD vertex count (${lodA[i]!.positions.length / 3}) < reference (${reference[i]!.positions.length / 3})`,
      );
      assert.deepEqual(lodA[i]!.positions, lodB[i]!.positions);
      assert.deepEqual(lodA[i]!.indices, lodB[i]!.indices);
    }
  });

  test("onRealizeProfile captures upper, lower, and tongue profiles without altering emitted meshes", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(
      syntheticMouthInputs(),
    ).mouth;
    const parts: IAutoMovieViewPart[] = humanMouthParts(mouth, 0.5);
    const lodOptions: IHumanMouthPreparationOptions = {
      collarColumns: 24,
      collarRows: 4,
      crownGrid: {
        stationChord: 0.00025,
        minStationStep: 0.001,
        maxStationStep: 0.003,
        phases: 24,
      },
      gumGrid: {
        stationChord: 0.0003,
        minStationStep: 0.0015,
        maxStationStep: 0.005,
        phases: 32,
      },
      tongueGrid: {
        stationChord: 0.0003,
        minStationStep: 0.0015,
        maxStationStep: 0.004,
        phases: 40,
      },
    };
    const baseline: IHumanMouthPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();
    const captured: Record<
      string,
      AutoMovieCoreConstruction.IRealizationProfile
    > = {};
    const profiled: IHumanMouthPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      {
        ...lodOptions,
        onRealizeProfile: (
          name: string,
          profile: AutoMovieCoreConstruction.IRealizationProfile,
        ): void => {
          captured[name] = profile;
        },
      },
    ).assemble();

    assert.deepEqual(
      Object.keys(captured).sort(),
      ["mouth.arch.lower", "mouth.arch.upper", "mouth.tongue"],
    );
    for (const key of ["mouth.arch.upper", "mouth.arch.lower", "mouth.tongue"]) {
      const entry: AutoMovieCoreConstruction.IRealizationProfile =
        captured[key]!;
      assert.ok(entry.totalMs >= 0);
      assert.ok(Object.keys(entry.phases).length > 0);
      assert.ok(Object.keys(entry.families).length > 0);
    }
    assert.equal(profiled.length, baseline.length);
    for (let i: number = 0; i < baseline.length; ++i) {
      assert.equal(profiled[i]!.name, baseline[i]!.name);
      assert.deepEqual(profiled[i]!.positions, baseline[i]!.positions);
      assert.deepEqual(profiled[i]!.indices, baseline[i]!.indices);
    }
  });
});
