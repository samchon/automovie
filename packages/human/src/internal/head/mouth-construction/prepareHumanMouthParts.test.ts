import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanConstruction,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import { createSyntheticHumanConstructionParams } from "../../test/skin-rig/createSyntheticHumanConstructionParams";
import { humanMouthCreate } from "../mouth/humanMouthCreate";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPreparationOptions } from "./IHumanMouthPreparationOptions";
import { humanMouthParts } from "./humanMouthParts";
import { prepareHumanMouthParts } from "./prepareHumanMouthParts";
import { readHumanMouthInputs } from "./readHumanMouthInputs";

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
  test("invalid contact intervals fail before any geometric reading", (): void => {
    const mouth: IHumanMouthConstructionParams =
      createSyntheticHumanConstructionParams().head.mouth;
    function unexpectedRead(): never {
      throw new Error("unexpected geometric reading");
    }
    function read(edit: Partial<IHumanMouthConstructionParams>): void {
      readHumanMouthInputs(
        { point: unexpectedRead, chart: unexpectedRead },
        { name: "unread", orientation: 1, jet: unexpectedRead },
        { ...mouth, ...edit },
      );
    }
    for (const contactSamples of [NaN, Infinity, 0, -1, 1.5, 0xffff_ffff])
      assert.throws((): void => read({ contactSamples }), /contactSamples/);
    for (const valleyReachMm of [NaN, -Infinity, Infinity, 0, -1])
      assert.throws((): void => read({ valleyReachMm }), /valleyReachMm/);
    assert.throws((): void => read({ mentonStationMm: NaN }), /mentonStationMm/);
    assert.throws((): void => read({ contactSamples: 1 }), /unexpected geometric/);
  });

  test("tongue geometry is identical with and without the dental arches", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(syntheticMouthInputs()).mouth;
    const step: number = 1.25;
    const chord: number = 0.00035;
    for (const invalid of [NaN, Infinity, 0, -1]) {
      assert.throws((): void => {
        humanMouthParts(mouth, invalid, "tongue");
      }, /mouth loft step/);
      assert.throws((): void => {
        prepareHumanMouthParts(mouth, [], invalid);
      }, /mouth chord/);
    }
    const expected: IAutoMovieHumanConstruction.IPiece = prepareHumanMouthParts(
      mouth, humanMouthParts(mouth, step, "tongue"), chord,
    ).tongue();
    const actual: IAutoMovieHumanConstruction.IPiece = prepareHumanMouthParts(
      mouth, humanMouthParts(mouth, step), chord,
    ).tongue();
    assert.deepEqual(expected.diagnostics, []);
    assert.equal(actual.positions.length, expected.positions.length);
    assert.equal(actual.name, expected.name);
    assert.deepEqual(actual.diagnostics, expected.diagnostics);
    assert.deepEqual(actual.indices, expected.indices);
    // Sampling a single part must also preserve the sign of zero. Compare the packed
    // bytes separately from the numeric reconstruction tests below.
    assert.deepEqual(
      new Uint8Array(Float64Array.from(actual.positions).buffer),
      new Uint8Array(Float64Array.from(expected.positions).buffer),
    );
  });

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

    const reference: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
    ).assemble();
    const lodA: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();
    const lodB: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();

    assert.deepEqual(
      lodA.map((p: IAutoMovieHumanConstruction.IPiece): string => p.name),
      reference.map((p: IAutoMovieHumanConstruction.IPiece): string => p.name),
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
    const baseline: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      lodOptions,
    ).assemble();
    const captured: Record<
      string,
      AutoMovieGeometryConstruction.IRealizationProfile
    > = {};
    const profiled: IAutoMovieHumanConstruction.IPiece[] = prepareHumanMouthParts(
      mouth,
      parts,
      0.0002,
      {
        ...lodOptions,
        onRealizeProfile: (
          name: string,
          profile: AutoMovieGeometryConstruction.IRealizationProfile,
        ): void => {
          captured[name] = profile;
        },
      },
    ).assemble();

    assert.deepEqual(
      Object.keys(captured).sort(),
      ["mouth.arch.lower", "mouth.arch.upper", "mouth.tongue"],
    );
    const upperTeeth: number = mouth.teeth.filter(
      (t: IAutoMovieHumanToothPlacement): boolean => t.jaw === "upper",
    ).length;
    const lowerTeeth: number = mouth.teeth.filter(
      (t: IAutoMovieHumanToothPlacement): boolean => t.jaw === "lower",
    ).length;
    for (const [key, expectedLofts, expectedMerges] of [
      ["mouth.arch.upper", 1 + upperTeeth, upperTeeth],
      ["mouth.arch.lower", 1 + lowerTeeth, lowerTeeth],
      ["mouth.tongue", 1, 0],
    ] as const) {
      const entry: AutoMovieGeometryConstruction.IRealizationProfile =
        captured[key]!;
      assert.ok(entry.totalMs >= 0);
      assert.ok(Object.keys(entry.phases).length > 0);
      assert.ok(Object.keys(entry.families).length > 0);
      assert.strictEqual(
        entry.counters.loftsCreated,
        expectedLofts,
        `${key}: expected exactly ${expectedLofts} loftsCreated (zero duplicate lofts), got ${entry.counters.loftsCreated}`,
      );
      assert.strictEqual(
        entry.counters.merges,
        expectedMerges,
        `${key}: expected exactly ${expectedMerges} merges, got ${entry.counters.merges}`,
      );
      assert.strictEqual(
        entry.counters.seedCalls,
        expectedMerges,
        `${key}: expected 1 seed call per tooth merge, got ${entry.counters.seedCalls}`,
      );
      assert.strictEqual(entry.counters.diffs, 0, `${key}: zero diffs`);
      assert.strictEqual(entry.counters.ports, 0, `${key}: zero ports`);
      assert.strictEqual(entry.counters.splits, 0, `${key}: zero splits`);
    }
    assert.equal(profiled.length, baseline.length);
    for (let i: number = 0; i < baseline.length; ++i) {
      assert.equal(profiled[i]!.name, baseline[i]!.name);
      assert.deepEqual(profiled[i]!.positions, baseline[i]!.positions);
      assert.deepEqual(profiled[i]!.indices, baseline[i]!.indices);
    }

    // Returned assembly methods `{ arch, assemble }` must memoize prepared
    // realizations and inner gum-axis sampling (`sampleGumAxis`) so repeated
    // calls never re-run preparation or realization.
    let upperGumAxisAtCalls: number = 0;
    const trackedParts: IAutoMovieViewPart[] = parts.map(
      (part: IAutoMovieViewPart): IAutoMovieViewPart =>
        part.name !== "mouth.gum.upper"
          ? part
          : {
              ...part,
              axis: {
                ...part.axis,
                at: (station: number): IAutoMovieLoftSectionFrame => {
                  ++upperGumAxisAtCalls;
                  return part.axis.at(station);
                },
              },
            },
    );
    const realizationCalls: string[] = [];
    const memoAssembly: ReturnType<typeof prepareHumanMouthParts> =
      prepareHumanMouthParts(mouth, trackedParts, 0.0002, {
        ...lodOptions,
        onRealizeProfile: (name: string): void => {
          realizationCalls.push(name);
        },
      });
    const upperFirst: [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] =
      memoAssembly.arch("upper");
    assert.ok(
      upperGumAxisAtCalls > 0,
      "first arch('upper') must sample gum axis during preparation and realization",
    );
    const axisCallsAfterFirstUpper: number = upperGumAxisAtCalls;
    const upperSecond: [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] =
      memoAssembly.arch("upper");
    assert.strictEqual(upperSecond, upperFirst);
    assert.strictEqual(
      upperGumAxisAtCalls,
      axisCallsAfterFirstUpper,
      "second arch('upper') must perform zero additional gum axis reads",
    );
    assert.deepStrictEqual(realizationCalls, ["mouth.arch.upper"]);

    const assembledFirst: IAutoMovieHumanConstruction.IPiece[] = memoAssembly.assemble();
    assert.strictEqual(
      upperGumAxisAtCalls,
      axisCallsAfterFirstUpper,
      "assemble() must reuse cached arch('upper') with zero additional upper gum axis reads",
    );
    assert.deepStrictEqual(realizationCalls, [
      "mouth.arch.upper",
      "mouth.arch.lower",
      "mouth.tongue",
    ]);
    const assembledSecond: IAutoMovieHumanConstruction.IPiece[] = memoAssembly.assemble();
    assert.strictEqual(assembledSecond, assembledFirst);
    assert.strictEqual(
      realizationCalls.length,
      3,
      "repeated assemble() and cached arch() must perform zero additional realizations",
    );
  });

  test("analytical cervical point seeds match independent default search-seeded arch realizations", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate(
      syntheticMouthInputs(),
    ).mouth;
    const parts: IAutoMovieViewPart[] = humanMouthParts(mouth, 0.5);
    const sources: Map<string, IAutoMovieViewPart> = new Map(
      parts.map((part: IAutoMovieViewPart): [string, IAutoMovieViewPart] => [
        part.name,
        part,
      ]),
    );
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
    };
    const assembly: ReturnType<typeof prepareHumanMouthParts> =
      prepareHumanMouthParts(mouth, parts, 0.0002, lodOptions);

    for (const jaw of ["upper", "lower"] as const) {
      const [enamel, gum]: [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece] =
        assembly.arch(jaw);
      assert.deepEqual(enamel.diagnostics, [], `${jaw} enamel diagnostics`);
      assert.deepEqual(gum.diagnostics, [], `${jaw} gum diagnostics`);

      const hostFace: string = `mouth.gum.${jaw}`;
      const jawSources: Map<string, IAutoMovieViewPart> = new Map<
        string,
        IAutoMovieViewPart
      >([[hostFace, sources.get(hostFace)!]]);
      const grid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> =
        new Map<string, IAutoMovieConstructionRealization.IFaceGrid>([
          [hostFace, lodOptions.gumGrid!],
        ]);
      let host: IAutoMovieConstructionNode = {
        type: "source",
        name: hostFace,
        source: hostFace,
      };
      for (const tooth of mouth.teeth) {
        if (tooth.jaw !== jaw) continue;
        const partFace: string = `mouth.tooth.${tooth.name}`;
        jawSources.set(partFace, sources.get(partFace)!);
        grid.set(partFace, lodOptions.crownGrid!);
        const breadth: number = (tooth.crown.width - tooth.crown.neck) / 8;
        host = AutoMovieHumanRootMerge.merge({
          name: `collar.${tooth.name}`,
          host,
          hostFace,
          part: { type: "source", name: partFace, source: partFace },
          partFace,
          chords: [breadth, breadth, breadth, breadth],
          scale: 1,
          along: false,
          mirrored: false,
          columns: lodOptions.collarColumns,
          rows: lodOptions.collarRows,
        });
      }
      const refReal: IAutoMovieConstructionRealization.IRealization =
        AutoMovieGeometryConstruction.realize(
          { name: `ref.mouth.arch.${jaw}`, root: host },
          { chord: 0.0002, grid, sources: jawSources },
        );
      assert.deepEqual(refReal.diagnostics, [], `${jaw} reference diagnostics`);
      const refTriCount: number = refReal.mesh.indices.length / 3;
      const gotTriCount: number =
        enamel.indices.length / 3 + gum.indices.length / 3;
      assert.equal(
        gotTriCount,
        refTriCount,
        `${jaw}: point-seeded triangle count (${gotTriCount}) must match search-seeded reference (${refTriCount})`,
      );
      // Verify the point-seeded arch matches the search-seeded reference within
      // AutoMovieHumanRootMerge's trace tolerance (1e-6 m): both seeds converge
      // to the same curve with identical triangle counts and zero diagnostics,
      // stopping inside the 1e-6 m solver tolerance ball (~1e-7 m centroid delta).
      let sumX: number = 0;
      let sumY: number = 0;
      let sumZ: number = 0;
      for (let i: number = 0; i < refReal.mesh.indices.length; ++i) {
        const v: number = refReal.mesh.indices[i]!;
        sumX += refReal.mesh.positions[3 * v]!;
        sumY += refReal.mesh.positions[3 * v + 1]!;
        sumZ += refReal.mesh.positions[3 * v + 2]!;
      }
      let gotX: number = 0;
      let gotY: number = 0;
      let gotZ: number = 0;
      for (const piece of [enamel, gum]) {
        for (let i: number = 0; i < piece.indices.length; ++i) {
          const v: number = piece.indices[i]!;
          gotX += piece.positions[3 * v]!;
          gotY += piece.positions[3 * v + 1]!;
          gotZ += piece.positions[3 * v + 2]!;
        }
      }
      const corners: number = refReal.mesh.indices.length;
      const centroidDelta: number =
        Math.hypot(gotX - sumX, gotY - sumY, gotZ - sumZ) / corners;
      assert.ok(
        centroidDelta < 1e-6,
        `${jaw}: point-seeded arch centroid diverged by ${centroidDelta} m from search-seeded reference`,
      );
    }
  });
});
