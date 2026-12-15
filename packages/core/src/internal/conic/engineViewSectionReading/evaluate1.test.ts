import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftSectionPhase,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
  IAutoMovieViewConic,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { AutoMovieCoreViewAxis } from "../../../geometry/surface/AutoMovieCoreViewAxis";
import { AutoMovieCoreViewConic } from "../../../geometry/curve/AutoMovieCoreViewConic";
import { AutoMovieCoreViewLoft } from "../../../geometry/loft/AutoMovieCoreViewLoft";
import { AutoMovieCoreViewSection } from "../../../geometry/surface/AutoMovieCoreViewSection";
import { AutoMovieCoreViewSectionField } from "../../../geometry/surface/AutoMovieCoreViewSectionField";
import { phase as nativePhase } from "../../loft/engineLoftSectionNative/phase";
import { point as nativePoint } from "../../loft/engineLoftSectionNative/point";
import { solidBodyMergeAtlas } from "../../solid-body/solidBodyMergeAtlas";
import { solidSurfaceJet1 } from "../../solid-join/solidSurfaceJet1";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { evaluate } from "./evaluate";
import { evaluate1 } from "./evaluate1";
import { evaluate1Conic } from "./evaluate1Conic";
import { evaluate1ConicPrepared } from "./evaluate1ConicPrepared";
import { prepare1Conic } from "./prepare1Conic";

describe("demand-driven D0 and D1 conic evaluators", (): void => {
  test("evaluate1 matches evaluate bitwise on [r, r_s, r_phi] across all quarters and orientations", (): void => {
    const extents: readonly IAutoMovieViewSectionField.IStationJet[] = [
      [14.5, 0.35, -0.02],
      [11.2, -0.25, 0.04],
      [13.8, 0.12, -0.01],
      [9.6, -0.42, 0.03],
    ];
    const shoulders: readonly IAutoMovieViewSectionField.IStationJet[] = [
      [0.44, 0.015, -0.002],
      [0.58, -0.018, 0.001],
      [0.37, 0.021, -0.003],
      [0.62, -0.009, 0.002],
    ];
    const prepared: IAutoMovieViewSectionField.IPrepared = requireGeometryValue(
      AutoMovieCoreViewSectionField.prepare(extents, shoulders),
    );
    const samples: number = 48;
    for (let i: number = 0; i < samples; ++i) {
      const phi: number = (2 * Math.PI * i) / samples + 0.017;
      const ray: IAutoMovieViewConic.IRay | null = AutoMovieCoreViewConic.read(
        prepared.geometry,
        phi,
      );
      assert.ok(ray !== null);
      const full: IAutoMovieViewSectionField.IRadialJet = requireGeometryValue(
        evaluate(prepared, ray),
      );
      const fast: readonly [number, number, number] = requireGeometryValue(
        evaluate1(prepared, ray),
      );
      assert.ok(Object.is(fast[0], full[0]));
      assert.ok(Object.is(fast[1], full[1]));
      assert.ok(Object.is(fast[2], full[2]));
      if (ray.kind === "conic") {
        const direct: readonly [number, number, number] = requireGeometryValue(
          evaluate1Conic(extents, shoulders, ray),
        );
        assert.ok(Object.is(direct[0], full[0]));
        assert.ok(Object.is(direct[1], full[1]));
        assert.ok(Object.is(direct[2], full[2]));
      }
    }
  });

  test("engineLoftSectionNative/point matches phase().p bitwise on 4-quarter conic and split-quarter chain", (): void => {
    const fourQuarter: IAutoMovieLoftViewRead.IValues = {
      extents: [14.5, 11.2, 13.8, 9.6],
      shoulders: [0.44, 0.58, 0.37, 0.62],
    };
    const splitChain: IAutoMovieLoftViewRead.IValues = {
      extents: [14.5, 11.2, 13.8, 9.6],
      shoulders: [0.44, 0.58, 0.37, 0.62],
      touch: [0.2, -0.15, 0.1, -0.05],
    };
    for (const inputs of [fourQuarter, splitChain]) {
      const readPhase: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase> =
        requireGeometryValue(nativePhase(inputs));
      const readPoint: IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple> =
        requireGeometryValue(nativePoint(inputs));
      for (let i: number = 0; i < 36; ++i) {
        const phi: number = (2 * Math.PI * i) / 36 + 0.031;
        const pFull: AutoMovieVector2Tuple = requireGeometryValue(readPhase(phi)).p;
        const pFast: AutoMovieVector2Tuple = requireGeometryValue(readPoint(phi));
        assert.ok(Object.is(pFast[0], pFull[0]));
        assert.ok(Object.is(pFast[1], pFull[1]));
      }
    }
  });

  test("solidChainSurface 8-slot LRU and inverted solidBodyMergeAtlas preserve D1 jet1 binding", (): void => {
    const stations: number[] = [0, 10, 20, 30];
    const outline = (
      tag: string,
      sign: 1 | -1,
    ): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `${tag}.${i}`,
          station,
          value: sign * (10 + (i === 1 ? 2 : i === 2 ? 1 : 0)),
        }),
      ),
    });
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `s.${i}`,
          station,
          value: AutoMovieCoreViewSection.ELLIPSE,
        }),
      ),
    };
    const part: IAutoMovieViewPart = {
      name: "tube",
      axis: AutoMovieCoreViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      order: 12,
      samples: 24,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create(part);
    assert.ok(loft.surface !== null);
    const surface: IAutoMovieSolidSurface = loft.surface;
    const read1: ReturnType<typeof solidSurfaceJet1.get> =
      solidSurfaceJet1.get(surface);
    assert.ok(read1 !== undefined);

    const oscillating: readonly number[] = [4, 10, 16, 4, 10, 16, 22, 26, 4];
    for (const s of oscillating) {
      const full: IAutoMovieSolidSurface.IJet = requireGeometryValue(
        surface.jet(s, 0.7),
      );
      const fast: IAutoMovieResult<
        { readonly p: readonly [number, number, number]; readonly u: readonly [number, number, number]; readonly v: readonly [number, number, number] },
        IAutoMovieGeometryError,
        null
      > = read1(s, 0.7);
      const fastVal: {
        readonly p: readonly [number, number, number];
        readonly u: readonly [number, number, number];
        readonly v: readonly [number, number, number];
      } = requireGeometryValue(fast);
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Object.is(fastVal.p[k], full.p[k]));
        assert.ok(Object.is(fastVal.u[k], full.u[k]));
        assert.ok(Object.is(fastVal.v[k], full.v[k]));
      }
    }

    const body: IAutoMovieSolidBody.IBody = {
      name: "inverted-body",
      faces: [
        {
          surface,
          stations: [0, 30],
          phases: [0, Math.PI],
          cycles: [],
          inverted: true,
        },
      ],
      mesh: {
        positions: [],
        coordinates: [],
        indices: [],
        owners: [],
      },
      blends: [],
    };
    const atlasResult: IAutoMovieSolidBody.IAtlasResult =
      solidBodyMergeAtlas(body);
    const flipped: IAutoMovieSolidSurface = atlasResult.atlas.faces[0]!;
    assert.notEqual(flipped, surface);
    assert.equal(flipped.orientation, -surface.orientation);
    assert.strictEqual(solidSurfaceJet1.get(flipped), read1);
  });

  test("prepare1Conic hoists station-only setup out of per-phase evaluate1ConicPrepared calls with bitwise parity", (): void => {
    const rawExtents: IAutoMovieViewSectionField.IStationJet[] = [
      [14.2, 0.35, -0.04],
      [11.8, -0.22, 0.03],
      [13.5, 0.18, 0.01],
      [10.9, -0.28, -0.02],
    ];
    const rawShoulders: IAutoMovieViewSectionField.IStationJet[] = [
      [0.54, 0.015, -0.002],
      [0.51, -0.01, 0.001],
      [0.57, 0.02, -0.003],
      [0.49, -0.008, 0.002],
    ];
    let extentReads: number = 0;
    let shoulderReads: number = 0;
    const countedExtents: readonly IAutoMovieViewSectionField.IStationJet[] =
      new Proxy<IAutoMovieViewSectionField.IStationJet[]>(rawExtents, {
        get(
          target: IAutoMovieViewSectionField.IStationJet[],
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) extentReads += 1;
          return Reflect.get(target, prop);
        },
      });
    const countedShoulders: readonly IAutoMovieViewSectionField.IStationJet[] =
      new Proxy<IAutoMovieViewSectionField.IStationJet[]>(rawShoulders, {
        get(
          target: IAutoMovieViewSectionField.IStationJet[],
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop))
            shoulderReads += 1;
          return Reflect.get(target, prop);
        },
      });

    const preparedConic: ReturnType<typeof prepare1Conic> = prepare1Conic(
      countedExtents,
      countedShoulders,
    );
    assert.ok(extentReads > 0 && shoulderReads > 0);
    extentReads = 0;
    shoulderReads = 0;

    const fullPrepared: IAutoMovieViewSectionField.IPrepared =
      requireGeometryValue(
        AutoMovieCoreViewSectionField.prepare(rawExtents, rawShoulders),
      );
    for (let i: number = 0; i < 32; ++i) {
      const phi: number = (2 * Math.PI * i) / 32;
      const ray: IAutoMovieViewConic.IRay | null = AutoMovieCoreViewConic.read(
        fullPrepared.geometry,
        phi,
      );
      if (ray === null || ray.kind !== "conic") continue;
      const fast: readonly [number, number, number] = requireGeometryValue(
        evaluate1ConicPrepared(preparedConic, ray),
      );
      const ref: readonly [number, number, number] = requireGeometryValue(
        evaluate1Conic(rawExtents, rawShoulders, ray),
      );
      for (let k: number = 0; k < 3; ++k) assert.ok(Object.is(fast[k], ref[k]));
    }
    // Zero re-reads of station inputs during all 32 per-phase evaluations.
    assert.equal(extentReads, 0);
    assert.equal(shoulderReads, 0);
  });
});
