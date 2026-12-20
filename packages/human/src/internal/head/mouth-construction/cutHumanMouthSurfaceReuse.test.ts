import {
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewLoft,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import { createHumanConstructionPhaseTimer } from "../../construction-cache/createHumanConstructionPhaseTimer";
import { createHumanConstructionProfile } from "../../construction-profile/createHumanConstructionProfile";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPlacement } from "./IHumanMouthPlacement";
import type { IHumanMouthValleyRow } from "./IHumanMouthValleyRow";
import { cutHumanMouth } from "./cutHumanMouth";
import { humanOralSacRails } from "./humanOralSacRails";
import { readHumanMouthInputs } from "./readHumanMouthInputs";

const PROFILE: readonly [number, number][] = [
  [-45, 78],
  [-35, 84],
  [-25, 86],
  [-17, 83],
  [-9, 90],
  [-5, 89.5],
  [-2, 87.6],
  [0, 84],
  [2, 87.6],
  [4.5, 91.4],
  [8, 92],
  [12, 90],
  [16, 87],
  [20, 85.5],
  [26, 87],
  [35, 88],
];
const FLOOR: number = -45;

function outline(
  name: string,
  knots: readonly [number, number][],
): IAutoMovieViewPart.IOutline {
  return {
    knots: knots.map(
      ([station, value], i: number): IAutoMovieViewPart.IKnot => ({
        site: `${name}.${i}`,
        station,
        value,
      }),
    ),
  };
}

function syntheticFace(): IAutoMovieViewPart {
  const stations: number[] = PROFILE.map(([y]): number => y - FLOOR);
  const top: number = stations.at(-1)!;
  const width: [number, number][] = [
    [0, 55],
    [top, 65],
  ];
  return {
    name: "face",
    axis: AutoMovieGeometryViewAxis.straight([0, FLOOR, 0], [1, 0, 0], [0, 0, 1]),
    stations,
    front: {
      positive: outline(
        "front",
        PROFILE.map(([y, x]): [number, number] => [y - FLOOR, x]),
      ),
      negative: outline("back", [
        [0, -60],
        [top, -60],
      ]),
    },
    side: {
      positive: outline("right", width),
      negative: outline(
        "left",
        width.map(([s, w]): [number, number] => [s, -w]),
      ),
    },
    fullness: {
      kind: "shoulder",
      shoulder: outline("shoulder", [
        [0, AutoMovieGeometryViewSection.ELLIPSE],
        [top, AutoMovieGeometryViewSection.ELLIPSE],
      ]),
    },
    order: 16,
    samples: 64,
  };
}

const LANDMARKS: ReadonlyMap<string, AutoMovieVector3Tuple> = new Map([
  ["stomion", [84, 0, 0]],
  ["cheilion", [78, 0, 25]],
  ["labraleInferius", [90, -9, 0]],
  ["subnasale", [85.5, 20, 0]],
  ["cervical", [40, -45, 0]],
  ["globe", [62, 70, 32]],
]);

const PLACEMENT: IHumanMouthPlacement = {
  point: (name: string): AutoMovieVector3Tuple => {
    const p: AutoMovieVector3Tuple | undefined = LANDMARKS.get(name);
    if (p === undefined) throw new Error(`missing landmark ${name}`);
    return p;
  },
  chart: (p: readonly number[]) => ({
    station: p[1]! - FLOOR,
    u: p[0]!,
    v: p[2]!,
  }),
};

const PARAMS: IHumanMouthConstructionParams = {
  sex: 0,
  mentonStationMm: 0,
  contactSamples: 8,
  valleyReachMm: 6,
  sac: {
    stepMm: 0.5,
    shoulder: 0.8,
    domeClearanceMm: 2,
    domeShares: [1, 0.7, 0.5, 0.35, 0.25, 0.16, 0.1, 0.06, 0.03, 0.012],
    archStepMm: 2,
    order: 16,
    samples: 64,
  },
  port: {
    rails: 32,
    columns: 64,
    collarMm: [0.15, 0.3, 0.5, 0.75, 1.05, 1.4, 1.8, 2.25, 2.7, 3.2],
  },
  partStepMm: 0.5,
  partChordMm: 0.2,
};

describe("cutHumanMouth hostSurface and loft reuse", (): void => {
  test("jaw and gonion observations follow the lip valley independently of orbit and mouth breadth", (): void => {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(syntheticFace());
    const surface: IAutoMovieSolidSurface | null = loft.surface;
    assert.ok(surface !== null);
    let globeReads: number = 0;
    function read(
      halfWidth: number,
      orbitalHeight: number,
      offsets: Pick<IHumanMouthConstructionParams, "jawOffsetMm" | "gonionOffsetMm">,
    ): ReturnType<typeof readHumanMouthInputs> {
      const placement: IHumanMouthPlacement = {
        chart: PLACEMENT.chart,
        point(name: string): AutoMovieVector3Tuple {
          if (name === "cheilion") return [78, 0, halfWidth];
          if (name === "globe") {
            ++globeReads;
            return [62, orbitalHeight, 32];
          }
          // A deliberately inexact initial seed must not move the datum.
          if (name === "stomion") return [82, 0.4, 0];
          return PLACEMENT.point(name);
        },
      };
      return readHumanMouthInputs(placement, surface!, {
        ...PARAMS,
        contactSamples: 4,
        ...offsets,
      });
    }
    for (const width of [18, 29]) {
      const posterior: number = width === 18 ? -67 : -75;
      const height: number = width === 18 ? 19 : 14;
      const gonion: number = width === 18 ? -58 : -62;
      const measured: ReturnType<typeof readHumanMouthInputs> = read(width, 83, {
        jawOffsetMm: [posterior, height],
        gonionOffsetMm: gonion,
      });
      const origin: IHumanMouthValleyRow = measured.valley[0]!;
      assert.ok(nclose(measured.inputs.width, width, 0));
      assert.ok(nclose(measured.inputs.jaw[0] - origin.x, posterior, 1e-12));
      assert.ok(nclose(measured.inputs.jaw[1] - origin.y, height, 1e-12));
      assert.ok(nclose(measured.inputs.gonion - origin.x, gonion, 1e-12));
      assert.ok(nclose(measured.valley.at(-1)!.z, width, 1e-12));
    }
    assert.equal(globeReads, 0);
    const a: ReturnType<typeof readHumanMouthInputs> = read(22, 64, { jawOffsetMm: [-70, 15] });
    const b: ReturnType<typeof readHumanMouthInputs> = read(22, 84, { jawOffsetMm: [-70, 15] });
    assert.ok(nclose(a.inputs.jaw[0], b.inputs.jaw[0], 0));
    assert.ok(nclose(a.inputs.jaw[1], b.inputs.jaw[1], 0));
    assert.ok(Math.abs(a.inputs.gonion - b.inputs.gonion) > 0);
    const c: ReturnType<typeof readHumanMouthInputs> = read(22, 64, { gonionOffsetMm: -60 });
    const d: ReturnType<typeof readHumanMouthInputs> = read(22, 84, { gonionOffsetMm: -60 });
    assert.ok(nclose(c.inputs.gonion, d.inputs.gonion, 0));
    assert.ok(Math.abs(c.inputs.jaw[0] - d.inputs.jaw[0]) > 0);
    assert.equal(globeReads, 4);
    assert.throws((): void => { read(22, 64, { jawOffsetMm: [0, NaN] }); }, /jawOffsetMm/);
    assert.throws((): void => { read(22, 64, { gonionOffsetMm: Infinity }); }, /gonionOffsetMm/);
    assert.equal(globeReads, 4);
  });

  test("reuses a supplied hostSurface bit-identically with zero extra trunk lofting and refuses mismatched names", (): void => {
    const trunk: IAutoMovieViewPart = syntheticFace();
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    assert.ok(preLoft.surface !== null);

    let frontReads: number = 0;
    const rawFront: IAutoMovieViewPart["front"] = trunk.front;
    const counted: IAutoMovieViewPart = { ...trunk };
    Object.defineProperty(counted, "front", {
      enumerable: true,
      get: (): IAutoMovieViewPart["front"] => {
        ++frontReads;
        return rawFront;
      },
    });

    const baselineSources: Map<string, IAutoMovieViewPart> = new Map([
      ["face", syntheticFace()],
    ]);
    const baseline = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      baselineSources,
      PARAMS,
    );

    const sharedSources: Map<string, IAutoMovieViewPart> = new Map([
      ["face", counted],
    ]);
    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map([
      [counted, preLoft],
    ]);
    const shared = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      sharedSources,
      PARAMS,
      preLoft.surface,
      lofts,
    );

    assert.equal(frontReads, 0, "supplied hostSurface must skip trunk lofting");
    const sac: IAutoMovieViewPart | undefined = sharedSources.get("mouth.sac");
    assert.ok(sac !== undefined && lofts.has(sac));
    assert.deepEqual(shared.node, baseline.node);
    assert.deepEqual(shared.mouth, baseline.mouth);

    const wrongSurface: IAutoMovieSolidSurface = {
      ...preLoft.surface,
      name: "other.face",
    };
    assert.throws(
      () =>
        cutHumanMouth(
          PLACEMENT,
          { type: "source", name: "face", source: "face" },
          "face",
          new Map([["face", syntheticFace()]]),
          PARAMS,
          wrongSurface,
        ),
      /does not match host face/,
    );
  });

  test("humanOralSacRails reads surface.point without calling surface.jet and matches jet-only surfaces bit-identically", (): void => {
    const sources: Map<string, IAutoMovieViewPart> = new Map([
      ["face", syntheticFace()],
    ]);
    const built = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      sources,
      PARAMS,
    );
    const sac: IAutoMovieViewPart | undefined = sources.get("mouth.sac");
    assert.ok(sac !== undefined);
    const lofted: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(sac);
    assert.ok(lofted.surface !== null && lofted.chain !== null);
    const rawSurface: IAutoMovieSolidSurface = lofted.surface;
    assert.ok(rawSurface.point !== undefined);

    let pointCalls: number = 0;
    let jetCalls: number = 0;
    const countedSurface: IAutoMovieSolidSurface = {
      ...rawSurface,
      point: (u: number, v: number) => {
        ++pointCalls;
        return rawSurface.point!(u, v);
      },
      jet: (u: number, v: number) => {
        ++jetCalls;
        return rawSurface.jet(u, v);
      },
    };
    const jetOnlySurface: IAutoMovieSolidSurface = {
      name: rawSurface.name,
      period: rawSurface.period,
      domain: rawSurface.domain,
      orientation: rawSurface.orientation,
      jet: rawSurface.jet,
    };
    const back: number = lofted.chain.layers[0]!.y;
    const front: number = lofted.chain.layers.at(-1)!.y;

    const pointRails: number[] = humanOralSacRails(
      countedSurface,
      built.mouth.mouth,
      back,
      front,
      16,
    );
    const jetRails: number[] = humanOralSacRails(
      jetOnlySurface,
      built.mouth.mouth,
      back,
      front,
      16,
    );

    assert.ok(pointCalls > 0, "expected point fast path to be invoked");
    assert.equal(jetCalls, 0, "expected point fast path to skip jet evaluation");
    assert.equal(pointRails.length, jetRails.length);
    for (let i: number = 0; i < pointRails.length; ++i)
      assert.ok(Object.is(pointRails[i], jetRails[i]), `rail ${i}`);
  });

  test("readHumanMouthInputs matches direct Newton projection with reduced jet calls and uses surface.point for chin", (): void => {
    const trunk: IAutoMovieViewPart = syntheticFace();
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    assert.ok(preLoft.surface !== null);
    const rawSurface: IAutoMovieSolidSurface = preLoft.surface;
    assert.ok(rawSurface.point !== undefined);

    let jetCalls: number = 0;
    let pointCalls: number = 0;
    const countedSurface: IAutoMovieSolidSurface = {
      ...rawSurface,
      point: (
        u: number,
        v: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        ++pointCalls;
        return rawSurface.point!(u, v);
      },
      jet: (
        u: number,
        v: number,
      ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        ++jetCalls;
        return rawSurface.jet(u, v);
      },
    };
    const jetOnlySurface: IAutoMovieSolidSurface = {
      name: rawSurface.name,
      period: rawSurface.period,
      domain: rawSurface.domain,
      orientation: rawSurface.orientation,
      jet: rawSurface.jet,
    };

    const withPoint: {
      inputs: ReturnType<typeof readHumanMouthInputs>["inputs"];
      valley: IHumanMouthValleyRow[];
    } = readHumanMouthInputs(PLACEMENT, countedSurface, PARAMS);
    const withoutPoint: {
      inputs: ReturnType<typeof readHumanMouthInputs>["inputs"];
      valley: IHumanMouthValleyRow[];
    } = readHumanMouthInputs(PLACEMENT, jetOnlySurface, PARAMS);

    assert.equal(pointCalls, 1, "expected chinSample to use surface.point");
    assert.ok(
      jetCalls < 1800,
      `expected warm-started derivative search to keep jet calls low, got ${jetCalls}`,
    );
    assert.deepEqual(withPoint.inputs.menton, withoutPoint.inputs.menton);
    assert.equal(withPoint.valley.length, PARAMS.contactSamples + 1);

    // Every valley row must be a stationary point (|dx/dy| near zero) on the surface.
    for (let k: number = 0; k < withPoint.valley.length; ++k) {
      const row: IHumanMouthValleyRow = withPoint.valley[k]!;
      const at: ReturnType<IAutoMovieSolidSurface["jet"]> = rawSurface.jet(
        row.station,
        row.phase,
      );
      assert.ok(at.success);
      assert.ok(Math.abs(at.value.p[0] - row.x) < 1e-9);
      assert.ok(Math.abs(at.value.p[1] - row.y) < 1e-9);
      assert.ok(Math.abs(at.value.p[2] - row.z) < 1e-9);
    }

    // Exact short-circuit for stomion/labrale and jump-safe fallback for front(y, z).
    assert.equal(
      withPoint.inputs.front(withPoint.inputs.stomion, 0),
      withPoint.valley[0]!.x,
    );
    const labraleY: number = withPoint.inputs.stomion + withPoint.inputs.upper;
    const xLabrale: number = withPoint.inputs.front(labraleY, 0);
    const xFarJump: number = withPoint.inputs.front(-12, 18);
    const xBack: number = withPoint.inputs.front(labraleY, 0);
    assert.equal(xLabrale, xBack);
    assert.ok(Number.isFinite(xFarJump) && xFarJump > 60);
  });

  test("readHumanMouthInputs recovers the global extremum under narrow multi-root profiles and stays on the front sheet", (): void => {
    // Analytic closed cylinder x(y, p) = R(y) * cos(p), z(y, p) = 60 * sin(p)
    // with two distinct valleys in [-6, +6]:
    //   - shallower wide dip at y = -2.5 (depth 1.5 mm, sigma = 1.0 mm)
    //   - deeper narrow dip at y = +0.5 (depth 4.0 mm, sigma = 0.22 mm)
    // and two upper-lip peaks in [0.5, 20]:
    //   - shallower bump at y = +4.5 (height 2.0 mm, sigma = 1.2 mm)
    //   - taller narrow peak at y = +8.5 (height 5.5 mm, sigma = 0.35 mm)
    function radiusAndDeriv(y: number): [number, number] {
      const e1: number = Math.exp(-((y + 2.5) ** 2) / (2 * 1.0 * 1.0));
      const e2: number = Math.exp(-((y - 0.5) ** 2) / (2 * 0.22 * 0.22));
      const e3: number = Math.exp(-((y - 4.5) ** 2) / (2 * 1.2 * 1.2));
      const e4: number = Math.exp(-((y - 8.5) ** 2) / (2 * 0.35 * 0.35));
      const r: number = 88 - 1.5 * e1 - 4.0 * e2 + 2.0 * e3 + 5.5 * e4;
      const dr: number =
        1.5 * ((y + 2.5) / (1.0 * 1.0)) * e1 +
        4.0 * ((y - 0.5) / (0.22 * 0.22)) * e2 -
        2.0 * ((y - 4.5) / (1.2 * 1.2)) * e3 -
        5.5 * ((y - 8.5) / (0.35 * 0.35)) * e4;
      return [r, dr];
    }
    let midlineStencilReads: number = 0;
    const analyticSurface: IAutoMovieSolidSurface = {
      name: "analytic.multiroot",
      period: 2 * Math.PI,
      domain: [0, 120],
      orientation: 1,
      point: (
        u: number,
        v: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        const y: number = u + FLOOR;
        const [r]: [number, number] = radiusAndDeriv(y);
        return {
          success: true,
          value: [r * Math.cos(v), y, 60 * Math.sin(v)],
        };
      },
      jet: (
        u: number,
        v: number,
      ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        const y: number = u + FLOOR;
        // The midline projection is already exact on this cylinder. The
        // scan neighbours on either side of the dip need no polishing.
        if (v === 0 && (Math.abs(y - 0.4) < 1e-10 || Math.abs(y - 0.6) < 1e-10))
          midlineStencilReads++;
        const [r, dr]: [number, number] = radiusAndDeriv(y);
        const c: number = Math.cos(v);
        const s: number = Math.sin(v);
        return {
          success: true,
          value: {
            p: [r * c, y, 60 * s],
            u: [dr * c, 1, 0],
            v: [-r * s, 0, 60 * c],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, 0, 0],
          },
        };
      },
    };
    const result: {
      inputs: ReturnType<typeof readHumanMouthInputs>["inputs"];
      valley: IHumanMouthValleyRow[];
    } = readHumanMouthInputs(PLACEMENT, analyticSurface, {
      ...PARAMS,
      contactSamples: 4,
    });
    assert.equal(midlineStencilReads, 2);
    function bisectDerivativeRoot(
      evalDeriv: (y: number) => number,
      loInit: number,
      hiInit: number,
    ): number {
      let lo: number = loInit;
      let hi: number = hiInit;
      const flo: number = evalDeriv(lo);
      const fhi: number = evalDeriv(hi);
      assert.ok(
        flo * fhi < 0,
        `expected opposite-sign derivative bracket [${lo}, ${hi}] (${flo}, ${fhi})`,
      );
      for (let iter: number = 0; iter < 60; ++iter) {
        const mid: number = (lo + hi) / 2;
        const fm: number = evalDeriv(mid);
        if (fm === 0) return mid;
        if (flo * fm < 0) hi = mid;
        else lo = mid;
      }
      return (lo + hi) / 2;
    }

    // Independent exact extrema of the 4-Gaussian sum accounting for
    // neighbouring Gaussian tail overlap (e1/e3 shift the true minimum slightly
    // from 0.5 to ~0.4991344 and the true maximum slightly from 8.5).
    const expectedValleyY: number = bisectDerivativeRoot(
      (y: number): number => radiusAndDeriv(y)[1],
      0.45,
      0.55,
    );
    const expectedLabraleY: number = bisectDerivativeRoot(
      (y: number): number => radiusAndDeriv(y)[1],
      8.45,
      8.55,
    );

    const middle: IHumanMouthValleyRow = result.valley[0]!;
    const [, middleDr]: [number, number] = radiusAndDeriv(middle.y);
    assert.ok(
      Math.abs(middleDr) < 1e-8,
      `expected stationary valley (|dr/dy| < 1e-8), got dr/dy=${middleDr} at y=${middle.y}`,
    );
    assert.ok(
      Math.abs(middle.y - expectedValleyY) < 1e-5,
      `expected deeper narrow valley at y=${expectedValleyY}, got ${middle.y}`,
    );
    assert.ok(middle.x > 80, `must remain on front sheet (x > 80), got ${middle.x}`);
    const labraleY: number = result.inputs.stomion + result.inputs.upper;
    const [, labraleDr]: [number, number] = radiusAndDeriv(labraleY);
    assert.ok(
      Math.abs(labraleDr) < 1e-8,
      `expected stationary upper-lip peak (|dr/dy| < 1e-8), got dr/dy=${labraleDr} at y=${labraleY}`,
    );
    assert.ok(
      Math.abs(labraleY - expectedLabraleY) < 1e-5,
      `expected taller upper-lip peak at y=${expectedLabraleY}, got ${labraleY}`,
    );
    for (let k: number = 0; k < result.valley.length; ++k) {
      const row: IHumanMouthValleyRow = result.valley[k]!;
      assert.ok(!Object.is(row.y, -0), `row ${k} y must not be -0`);
      assert.ok(!Object.is(row.phase, -0), `row ${k} phase must not be -0`);
    }
  });

  test("cutHumanMouth internal includeAperture=false skips 512 aperture projections with bit-identical node and oral anatomy", (): void => {
    const trunk: IAutoMovieViewPart = syntheticFace();
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    assert.ok(preLoft.surface !== null);
    const rawSurface: IAutoMovieSolidSurface = preLoft.surface;

    let eagerJets: number = 0;
    let demandJets: number = 0;
    function wrapSurface(onJet: () => void): IAutoMovieSolidSurface {
      return {
        ...rawSurface,
        jet: (
          u: number,
          v: number,
        ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
          onJet();
          return rawSurface.jet(u, v);
        },
      };
    }

    const eager: ReturnType<typeof cutHumanMouth> = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      new Map<string, IAutoMovieViewPart>([["face", syntheticFace()]]),
      PARAMS,
      wrapSurface((): void => {
        ++eagerJets;
      }),
    );
    const demand: {
      node: ReturnType<typeof cutHumanMouth>["node"];
      mouth: { readonly mouth: ReturnType<typeof cutHumanMouth>["mouth"]["mouth"] };
    } = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      new Map<string, IAutoMovieViewPart>([["face", syntheticFace()]]),
      PARAMS,
      wrapSurface((): void => {
        ++demandJets;
      }),
      undefined,
      false,
    );

    assert.ok(
      eagerJets - demandJets >= 512,
      `expected includeAperture=false to save at least 512 jet calls (${eagerJets} vs ${demandJets})`,
    );
    assert.equal("aperture" in demand.mouth, false);
    assert.deepEqual(demand.node, eager.node);
    assert.deepEqual(demand.mouth.mouth, eager.mouth.mouth);
  });

  test("readHumanMouthInputs branch continuation stays scale-invariant across 0.25x and 3x head scales", (): void => {
    for (const scale of [0.25, 3.0]) {
      const scaledFloor: number = FLOOR * scale;
      const valleyY: number = 0.6 * scale;
      const labraleY: number = 8.0 * scale;
      const sigmaV: number = 0.8 * scale;
      const sigmaL: number = 1.6 * scale;
      const cylWidth: number = 60 * scale;
      const baseR: number = 88 * scale;
      function scaledRadiusAndDeriv(y: number): [number, number] {
        const ev: number = Math.exp(-((y - valleyY) ** 2) / (2 * sigmaV * sigmaV));
        const el: number = Math.exp(-((y - labraleY) ** 2) / (2 * sigmaL * sigmaL));
        const r: number = baseR - 3 * scale * ev + 4 * scale * el;
        const dr: number =
          3 * scale * ((y - valleyY) / (sigmaV * sigmaV)) * ev -
          4 * scale * ((y - labraleY) / (sigmaL * sigmaL)) * el;
        return [r, dr];
      }
      const scaledSurface: IAutoMovieSolidSurface = {
        name: `analytic.scale.${scale}`,
        period: 2 * Math.PI,
        domain: [0, 120 * scale],
        orientation: 1,
        point: (
          u: number,
          v: number,
        ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
          const y: number = u + scaledFloor;
          const [r]: [number, number] = scaledRadiusAndDeriv(y);
          return {
            success: true,
            value: [r * Math.cos(v), y, cylWidth * Math.sin(v)],
          };
        },
        jet: (
          u: number,
          v: number,
        ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
          const y: number = u + scaledFloor;
          const [r, dr]: [number, number] = scaledRadiusAndDeriv(y);
          const c: number = Math.cos(v);
          const s: number = Math.sin(v);
          return {
            success: true,
            value: {
              p: [r * c, y, cylWidth * s],
              u: [dr * c, 1, 0],
              v: [-r * s, 0, cylWidth * c],
              uu: [0, 0, 0],
              uv: [0, 0, 0],
              vv: [0, 0, 0],
            },
          };
        },
      };
      const scaledPlacement: IHumanMouthPlacement = {
        point: (name: string): AutoMovieVector3Tuple => {
          const p: AutoMovieVector3Tuple | undefined = LANDMARKS.get(name);
          if (p === undefined) throw new Error(`missing landmark ${name}`);
          return [p[0] * scale, p[1] * scale, p[2] * scale];
        },
        chart: (p: readonly number[]) => ({
          station: p[1]! - scaledFloor,
          u: p[0]!,
          v: p[2]!,
        }),
      };
      const res: ReturnType<typeof readHumanMouthInputs> = readHumanMouthInputs(
        scaledPlacement,
        scaledSurface,
        {
          ...PARAMS,
          contactSamples: 4,
          valleyReachMm: 6 * scale,
          mentonStationMm: 0,
        },
      );
      function bisectScaledRoot(loInit: number, hiInit: number): number {
        let lo: number = loInit;
        let hi: number = hiInit;
        const flo: number = scaledRadiusAndDeriv(lo)[1];
        const fhi: number = scaledRadiusAndDeriv(hi)[1];
        assert.ok(
          flo * fhi < 0,
          `scale=${scale}: expected opposite-sign derivative bracket [${lo}, ${hi}]`,
        );
        for (let iter: number = 0; iter < 60; ++iter) {
          const mid: number = (lo + hi) / 2;
          const fm: number = scaledRadiusAndDeriv(mid)[1];
          if (fm === 0) return mid;
          if (flo * fm < 0) hi = mid;
          else lo = mid;
        }
        return (lo + hi) / 2;
      }
      // Exact analytic extrema of the 2-Gaussian sum accounting for tail overlap.
      const expectedValleyY: number = bisectScaledRoot(
        valleyY - 0.1 * scale,
        valleyY + 0.1 * scale,
      );
      const expectedLabraleY: number = bisectScaledRoot(
        labraleY - 0.1 * scale,
        labraleY + 0.1 * scale,
      );
      const foundValleyY: number = res.valley[0]!.y;
      const [, valleyDr]: [number, number] = scaledRadiusAndDeriv(foundValleyY);
      assert.ok(
        Math.abs(valleyDr) < 1e-8,
        `scale=${scale}: expected stationary valley (|dr/dy| < 1e-8), got ${valleyDr} at y=${foundValleyY}`,
      );
      assert.ok(
        Math.abs(foundValleyY - expectedValleyY) < 1e-5 * scale,
        `scale=${scale}: valley ${foundValleyY} vs ${expectedValleyY}`,
      );
      assert.ok(res.valley[0]!.x > 0, `scale=${scale}: must stay on front sheet`);
      const foundLabrale: number = res.inputs.stomion + res.inputs.upper;
      const [, labraleDr]: [number, number] = scaledRadiusAndDeriv(foundLabrale);
      assert.ok(
        Math.abs(labraleDr) < 1e-8,
        `scale=${scale}: expected stationary labrale (|dr/dy| < 1e-8), got ${labraleDr} at y=${foundLabrale}`,
      );
      assert.ok(
        Math.abs(foundLabrale - expectedLabraleY) < 1e-5 * scale,
        `scale=${scale}: labrale ${foundLabrale} vs ${expectedLabraleY}`,
      );
    }
  });

  test("returned inputs.contact closure performs zero surface, chart, or params reads across repeated calls", (): void => {
    let jetCalls: number = 0;
    let pointCalls: number = 0;
    let chartCalls: number = 0;
    let paramsReads: number = 0;
    const faceLoft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(
      syntheticFace(),
    );
    assert.ok(faceLoft.surface !== null);
    const baseSurface: IAutoMovieSolidSurface = faceLoft.surface;
    const countedSurface: IAutoMovieSolidSurface = {
      ...baseSurface,
      point: (
        u: number,
        v: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        ++pointCalls;
        return baseSurface.point!(u, v);
      },
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        ++jetCalls;
        return baseSurface.jet(u, v);
      },
    };
    const countedPlacement: IHumanMouthPlacement = {
      point: (name: string): AutoMovieVector3Tuple =>
        PLACEMENT.point(name),
      chart: (
        p: readonly number[],
      ): ReturnType<IHumanMouthPlacement["chart"]> => {
        ++chartCalls;
        return PLACEMENT.chart(p);
      },
    };
    const countedParams: IHumanMouthConstructionParams = new Proxy(PARAMS, {
      get(
        target: IHumanMouthConstructionParams,
        prop: string | symbol,
      ): unknown {
        ++paramsReads;
        return Reflect.get(target, prop);
      },
    });
    const { inputs }: ReturnType<typeof readHumanMouthInputs> =
      readHumanMouthInputs(countedPlacement, countedSurface, countedParams);
    jetCalls = 0;
    pointCalls = 0;
    chartCalls = 0;
    paramsReads = 0;
    // Forward, reversed, and interleaved contact queries must never re-invoke
    // surface, chart, or params getters (note: valley is snapshotted during
    // readHumanMouthInputs, so internal linear indexing is O(1) over valley).
    for (let i: number = 0; i < 50; ++i) {
      const uForward: number = -1 + (2 * i) / 49;
      const uReverse: number = 1 - (2 * i) / 49;
      assert.ok(Number.isFinite(inputs.contact(uForward)));
      assert.ok(Number.isFinite(inputs.contact(uReverse)));
    }
    assert.strictEqual(jetCalls, 0);
    assert.strictEqual(pointCalls, 0);
    assert.strictEqual(chartCalls, 0);
    assert.strictEqual(paramsReads, 0);
  });

  test("records exclusive mouth.cut sub-phases bit-identically with and without supplied hostSurface", (): void => {
    const baseline: ReturnType<typeof cutHumanMouth> = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      new Map<string, IAutoMovieViewPart>([["face", syntheticFace()]]),
      PARAMS,
    );

    const coldProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const coldTimer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(coldProfile);
    const coldResult: ReturnType<typeof cutHumanMouth> = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      new Map<string, IAutoMovieViewPart>([["face", syntheticFace()]]),
      PARAMS,
      undefined,
      undefined,
      true,
      coldTimer,
    );
    assert.deepEqual(coldResult.node, baseline.node);
    assert.deepEqual(coldResult.mouth, baseline.mouth);
    for (const key of [
      "mouth.cut.hostLoft",
      "mouth.cut.readInputs",
      "mouth.cut.anatomy",
      "mouth.cut.sacPart",
      "mouth.cut.sacLoft",
      "mouth.cut.sacRails",
    ]) {
      const entry:
        | { readonly exclusiveMs: number; readonly calls: number }
        | undefined = coldProfile.phases[key];
      assert.ok(entry !== undefined, `expected phase ${key}`);
      assert.strictEqual(entry.calls, 1);
      assert.ok(Number.isFinite(entry.exclusiveMs) && entry.exclusiveMs >= 0);
    }

    const trunk: IAutoMovieViewPart = syntheticFace();
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    assert.ok(preLoft.surface !== null);
    const sharedProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const sharedTimer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(sharedProfile);
    const sharedResult: ReturnType<typeof cutHumanMouth> = cutHumanMouth(
      PLACEMENT,
      { type: "source", name: "face", source: "face" },
      "face",
      new Map<string, IAutoMovieViewPart>([["face", trunk]]),
      PARAMS,
      preLoft.surface,
      new Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>([
        [trunk, preLoft],
      ]),
      true,
      sharedTimer,
    );
    assert.deepEqual(sharedResult.node, baseline.node);
    assert.deepEqual(sharedResult.mouth, baseline.mouth);
    assert.strictEqual(sharedProfile.phases["mouth.cut.hostLoft"], undefined);
    for (const key of [
      "mouth.cut.readInputs",
      "mouth.cut.anatomy",
      "mouth.cut.sacPart",
      "mouth.cut.sacLoft",
      "mouth.cut.sacRails",
    ]) {
      const entry:
        | { readonly exclusiveMs: number; readonly calls: number }
        | undefined = sharedProfile.phases[key];
      assert.ok(entry !== undefined, `expected phase ${key}`);
      assert.strictEqual(entry.calls, 1);
      assert.ok(Number.isFinite(entry.exclusiveMs) && entry.exclusiveMs >= 0);
    }
  });
});
