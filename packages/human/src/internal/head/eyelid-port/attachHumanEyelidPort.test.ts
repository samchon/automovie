import {
  AutoMovieGeometryConstructionSplitBand,
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewLoft,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import { nclose, throwsError } from "@automovie/config";

import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanEyeConstructionParams } from "../eye-construction/IHumanEyeConstructionParams";
import type { IHumanEyePlacement } from "../eye-construction/IHumanEyePlacement";
import { buildHumanEyeGlobes } from "../eye-construction/buildHumanEyeGlobes";
import { cutHumanEyeOrbit } from "../eye-construction/cutHumanEyeOrbit";
import { attachHumanEyelidPort } from "./attachHumanEyelidPort";
import { humanEyelidPortBand } from "./humanEyelidPortBand";

const IDENTITY: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

function constantOutline(
  name: string,
  stations: readonly number[],
  value: number,
): IAutoMovieViewPart.IOutline {
  return {
    knots: stations.map(
      (station: number, i: number): IAutoMovieViewPart.IKnot => ({
        site: `${name}.${i}`,
        station,
        value,
      }),
    ),
  };
}

function syntheticHeadWall(
  axis: IAutoMovieViewAxis.IAxis,
  radiusMm: number,
): IAutoMovieViewPart {
  const stations: number[] = Array.from(
    { length: 11 },
    (_: unknown, i: number): number => i * 20,
  );
  const ellipse: number = AutoMovieGeometryViewSection.ELLIPSE;
  return {
    name: "trunk",
    axis,
    stations,
    front: {
      positive: constantOutline("front.pos", stations, radiusMm),
      negative: constantOutline("front.neg", stations, -radiusMm),
    },
    side: {
      positive: constantOutline("side.pos", stations, radiusMm),
      negative: constantOutline("side.neg", stations, -radiusMm),
    },
    fullness: {
      kind: "shoulder",
      shoulder: constantOutline("shoulder", stations, ellipse),
    },
    order: 16,
    samples: 64,
  };
}

function syntheticPlacement(): IHumanEyePlacement {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map([
    ["head", { origin: [0, 100, 0], axes: IDENTITY }],
    ["eye", { origin: [68, 100, 30], axes: IDENTITY }],
  ]);
  const points: ReadonlyMap<string, AutoMovieVector3Tuple> = new Map([
    ["endocanthion", [74, 100, 18]],
    ["exocanthion", [74, 100, 42]],
  ]);
  return {
    frames,
    point: (name: string): AutoMovieVector3Tuple => {
      const value: AutoMovieVector3Tuple | undefined = points.get(name);
      if (value === undefined) throw new Error("missing landmark " + name);
      return value;
    },
  };
}

function syntheticParams(
  overrides?: Partial<IHumanEyeConstructionParams>,
): IHumanEyeConstructionParams {
  return {
    globeDiameterMm: 24,
    apexRecessionMm: 0,
    equatorRecessionMm: 0,
    posteriorRecessionMm: 0,
    limbalWidthMm: 3,
    visibleCapAdvanceMm: 0,
    capBlendMm: 4,
    conjunctivalGapMm: 0.5,
    eyelidPort: {
      referenceCanthalSpanMm: 24,
      rimCentreMm: [0, 0],
      columns: 24,
      rows: 4,
      railScanMm: 0.5,
      hostArches: {
        tipFilletMm: 0.4,
        upper: [
          [-6, 0],
          [-3, 2.25],
          [0, 3],
          [3, 2.25],
          [6, 0],
        ],
        lower: [
          [-6, 0],
          [-3, -2.25],
          [0, -3],
          [3, -2.25],
          [6, 0],
        ],
      },
      pocketArches: {
        tipFilletMm: 0.4,
        upper: [
          [-7, 0],
          [-3.5, 2.6],
          [0, 3.5],
          [3.5, 2.6],
          [7, 0],
        ],
        lower: [
          [-7, 0],
          [-3.5, -2.6],
          [0, -3.5],
          [3.5, -2.6],
          [7, 0],
        ],
      },
    },
    ...overrides,
  };
}

describe("attachHumanEyelidPort and cutHumanEyeOrbit", () => {
  test("grows orbital pockets by conjunctivalGapMm and projects symmetric bilateral ports on a cylindrical wall", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const params: IHumanEyeConstructionParams = syntheticParams();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    const result: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      sources,
      params,
    );
    const globes: IAutoMovieViewPart[] = buildHumanEyeGlobes(placed, params);
    const pocket: IAutoMovieViewPart | undefined = sources.get("eye.pocket");
    const pocketMirror: IAutoMovieViewPart | undefined =
      sources.get("eye.pocket.mirror");
    assert.ok(pocket !== undefined && pocketMirror !== undefined);

    // Orbital pocket clears the seated globe by exactly conjunctivalGapMm at the equator.
    const globeMaxRadius: number = Math.max(
      ...globes[0]!.side.positive.knots.map(
        (k: IAutoMovieViewPart.IKnot): number => k.value,
      ),
    );
    const pocketMaxRadius: number = Math.max(
      ...pocket.side.positive.knots.map(
        (k: IAutoMovieViewPart.IKnot): number => k.value,
      ),
    );
    assert.ok(
      nclose(pocketMaxRadius - globeMaxRadius, params.conjunctivalGapMm, 1e-12),
    );

    // Two port nodes wrap the host: negative side outermost, positive side inside.
    assert.strictEqual(result.type, "port");
    const negativePort: IAutoMovieConstructionPort = result;
    assert.strictEqual(negativePort.host.type, "port");
    const positivePort: IAutoMovieConstructionPort = negativePort.host;

    assert.strictEqual(positivePort.band, humanEyelidPortBand("eye.pocket"));
    assert.strictEqual(
      negativePort.band,
      humanEyelidPortBand("eye.pocket.mirror"),
    );
    assert.strictEqual(positivePort.loop.sense, 1);
    assert.strictEqual(negativePort.loop.sense, -1);
    assert.ok(
      nclose(positivePort.loop.centre.station, 0.1, 1e-4),
      `expected station near 0.1 m, got ${positivePort.loop.centre.station}`,
    );
    assert.ok(
      nclose(
        positivePort.loop.centre.station,
        negativePort.loop.centre.station,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        positivePort.loop.centre.phase,
        -negativePort.loop.centre.phase,
        1e-12,
      ),
    );
    const expectedMidPhase: number =
      (Math.asin(24 / 80) + Math.asin(36 / 80)) / 2;
    assert.ok(
      nclose(positivePort.loop.centre.phase, expectedMidPhase, 5e-3),
    );
    assert.strictEqual(positivePort.rails?.length, params.eyelidPort.columns);
    assert.strictEqual(negativePort.rails?.length, params.eyelidPort.columns);
    for (let i: number = 0; i < params.eyelidPort.columns; ++i) {
      assert.ok(positivePort.rails![i]! > 0);
      assert.ok(negativePort.rails![i]! > 0);
      assert.ok(nclose(positivePort.rails![i]!, negativePort.rails![i]!, 1e-9));
    }
  });

  test("derives its projection seed on a curved trunk axis without straight-axis assumptions", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const params: IHumanEyeConstructionParams = syntheticParams();
    // Axis bends significantly in X between station 0 (-18 mm), station 100 (0 mm), and station 200 (-12 mm).
    const curvedAxis: IAutoMovieViewAxis.IAxis = AutoMovieGeometryViewAxis.level(
      [
        { station: 0, value: -18 },
        { station: 100, value: 0 },
        { station: 200, value: -12 },
      ],
      [
        { station: 0, value: 0 },
        { station: 200, value: 0 },
      ],
    );
    const trunk: IAutoMovieViewPart = syntheticHeadWall(curvedAxis, 80);
    const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    const result: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      sources,
      params,
    );
    assert.strictEqual(result.type, "port");
    assert.ok(nclose(result.loop.centre.station, 0.1, 1e-3));
    assert.strictEqual(result.rails?.length, params.eyelidPort.columns);
    for (const rail of result.rails!) assert.ok(rail > 0);
  });

  test("derives posterior pocket loop and attaches per-column tarsal margin shelf profiles without pocketArches", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const base: IHumanEyeConstructionParams = syntheticParams();
    const params: IHumanEyeConstructionParams = {
      ...base,
      eyelidPort: {
        referenceCanthalSpanMm: base.eyelidPort.referenceCanthalSpanMm,
        rimCentreMm: base.eyelidPort.rimCentreMm,
        columns: 32,
        rows: 8,
        railScanMm: base.eyelidPort.railScanMm,
        hostArches: base.eyelidPort.hostArches,
        marginShelf: {
          upperMarginThicknessMm: 2.0,
          lowerMarginThicknessMm: 1.8,
          upperRecessMm: 0.9,
          lowerRecessMm: 0.85,
          canthalRecessMm: 0.3,
          shelfSquareness: 0.14,
          canthalFadeRad: 0.45,
        },
      },
    };
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    const result: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      sources,
      params,
    );
    assert.strictEqual(result.type, "port");
    const negativePort: IAutoMovieConstructionPort = result;
    assert.strictEqual(negativePort.host.type, "port");
    const positivePort: IAutoMovieConstructionPort = negativePort.host;

    assert.strictEqual(positivePort.ribbons, "column");
    assert.strictEqual(negativePort.ribbons, "column");
    assert.deepEqual(positivePort.profiles, negativePort.profiles);
    function lift(clock: number): number {
      let value: number = 0;
      for (const profile of positivePort.profiles!)
        value += profile.knots[0]![1] * AutoMovieGeometryConstructionSplitBand.weight(clock, profile);
      return value;
    }
    // The arch's recess narrows towards either commissure. A fixed-height
    // platform right up to the angular window overhangs that narrow bevel.
    for (const apex of [0, Math.PI]) {
      const centre: number = lift(apex);
      assert.ok(centre > 0);
      for (const offset of [-Math.PI / 4, Math.PI / 4]) {
        const flank: number = lift(apex + offset);
        assert.ok(flank > 0 && flank < centre, `flank ${flank}, centre ${centre}`);
      }
    }
    // Outward ciliary shelf lift uses positive depth along the recessed port's outward
    // band normal at interior band shares (0 < t < 1), preserving globe clearance and
    // leaving host and pocket boundary 2-jets untouched.
    for (const profile of positivePort.profiles!) {
      assert.ok(profile.knots.length >= 1);
      assert.ok(profile.transition > 0);
      for (const [share, depth] of profile.knots) {
        assert.ok(share > 0 && share < 1);
        assert.ok(depth > 0);
      }
    }
    // Bilateral rail lengths remain symmetric under the mirrored pocket phase map
    // (eye.pocket.mirror flips Y and Z axes so column k maps to (N/2 - k) mod N).
    assert.strictEqual(positivePort.rails?.length, 32);
    for (let i: number = 0; i < 32; ++i) {
      const mirrored: number = (16 - i + 32) % 32;
      assert.ok(positivePort.rails![i]! > 0);
      assert.ok(
        nclose(positivePort.rails![i]!, negativePort.rails![mirrored]!, 1e-9),
      );
    }
  });

  test("canthal breadth scales the opening independently of measured recess and shelf thickness", (): void => {
    const base: IHumanEyeConstructionParams = syntheticParams();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    function cut(halfSpan: number, reference: number, outlineScale: number): IAutoMovieConstructionPort {
      const placed: IHumanEyePlacement = {
        frames: syntheticPlacement().frames,
        point(name: string): AutoMovieVector3Tuple {
          if (name === "endocanthion") return [74, 100, 30 - halfSpan];
          if (name === "exocanthion") return [74, 100, 30 + halfSpan];
          throw new Error("unexpected landmark " + name);
        },
      };
      function resize([z, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple {
        return [z * outlineScale, y * outlineScale];
      }
      const host: IAutoMovieConstructionNode = { name: "trunk", type: "source", source: "trunk" };
      const node: IAutoMovieConstructionNode = cutHumanEyeOrbit(
        placed,
        host,
        trunk.name,
        new Map([[trunk.name, trunk]]),
        {
          ...base,
          eyelidPort: {
            referenceCanthalSpanMm: reference,
            rimCentreMm: [0, 0],
            columns: 24,
            rows: 4,
            railScanMm: 0.5,
            hostArches: {
              tipFilletMm: 0.4 * outlineScale,
              upper: base.eyelidPort.hostArches.upper.map(resize),
              lower: base.eyelidPort.hostArches.lower.map(resize),
            },
            marginShelf: {
              upperMarginThicknessMm: 1.8,
              lowerMarginThicknessMm: 1.6,
              upperRecessMm: 0.75,
              lowerRecessMm: 0.55,
              canthalRecessMm: 0.2,
              shelfSquareness: 0.2,
              canthalFadeRad: 0.4,
            },
          },
        },
      );
      assert.equal(node.type, "port");
      assert.equal(node.host.type, "port");
      return node.host;
    }
    function lift(port: IAutoMovieConstructionPort, clock: number): number {
      let depth: number = 0;
      for (const profile of port.profiles!)
        depth += profile.knots[0]![1] * AutoMovieGeometryConstructionSplitBand.weight(clock, profile);
      return depth;
    }
    // Each physical opening has two equivalent descriptions. The directly
    // measured curve needs no resizing. Rails and shelf depths are in metres.
    for (const halfSpan of [9, 15]) {
      const resized: IAutoMovieConstructionPort = cut(halfSpan, 24, 1);
      const measured: IAutoMovieConstructionPort = cut(halfSpan, 2 * halfSpan, halfSpan / 12);
      assert.ok(resized.rails && measured.rails);
      assert.equal(resized.rails.length, 24);
      assert.equal(measured.rails.length, 24);
      for (let i: number = 0; i < 24; ++i) {
        assert.ok(nclose(resized.rails[i]!, measured.rails[i]!, 1e-10));
        const clock: number = (2 * Math.PI * i) / 24;
        const expected: number = lift(measured, clock);
        if (i === 0 || i === 12) assert.ok(expected > 0);
        assert.ok(nclose(lift(resized, clock), expected, 1e-12));
      }
    }
  });

  test("refuses non-positive pocket gap, rail scan step, or reference canthal span", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    for (const railScanMm of [Number.MIN_VALUE, Infinity]) {
      assert.ok(
        throwsError(
          (): IAutoMovieConstructionNode => cutHumanEyeOrbit(
            placed,
            host,
            "trunk",
            new Map([["trunk", trunk]]),
            syntheticParams({ eyelidPort: { ...syntheticParams().eyelidPort, railScanMm } }),
          ),
          "railScanMm",
        ),
      );
    }
    assert.ok(
      throwsError(
        () =>
          cutHumanEyeOrbit(
            placed,
            host,
            "trunk",
            new Map([["trunk", trunk]]),
            syntheticParams({ conjunctivalGapMm: 0 }),
          ),
        "conjunctivalGapMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          cutHumanEyeOrbit(
            placed,
            host,
            "trunk",
            new Map([["trunk", trunk]]),
            syntheticParams({
              eyelidPort: { ...syntheticParams().eyelidPort, railScanMm: 0 },
            }),
          ),
        "railScanMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          cutHumanEyeOrbit(
            placed,
            host,
            "trunk",
            new Map([["trunk", trunk]]),
            syntheticParams({
              eyelidPort: {
                ...syntheticParams().eyelidPort,
                referenceCanthalSpanMm: 0,
              },
            }),
          ),
        "referenceCanthalSpanMm",
      ),
    );
  });

  test("reuses a supplied hostSurface bit-identically with zero extra trunk lofting and refuses mismatched names", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const params: IHumanEyeConstructionParams = syntheticParams();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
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
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    const baselineSources: Map<string, IAutoMovieViewPart> = new Map([
      ["trunk", trunk],
    ]);
    const baseline: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      baselineSources,
      params,
    );

    const sharedSources: Map<string, IAutoMovieViewPart> = new Map([
      ["trunk", counted],
    ]);
    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map([
      [counted, preLoft],
    ]);
    const shared: IAutoMovieConstructionNode = cutHumanEyeOrbit(
      placed,
      host,
      "trunk",
      sharedSources,
      params,
      preLoft.surface,
      lofts,
    );

    assert.equal(frontReads, 0, "supplied hostSurface must skip trunk lofting");
    const pocket: IAutoMovieViewPart | undefined = sharedSources.get("eye.pocket");
    const pocketMirror: IAutoMovieViewPart | undefined =
      sharedSources.get("eye.pocket.mirror");
    assert.ok(
      pocket !== undefined &&
        pocketMirror !== undefined &&
        lofts.has(pocket) &&
        lofts.has(pocketMirror),
    );
    assert.deepEqual(shared, baseline);

    const wrongSurface: IAutoMovieSolidSurface = {
      ...preLoft.surface,
      name: "other.trunk",
    };
    assert.ok(
      throwsError(
        () =>
          cutHumanEyeOrbit(
            placed,
            host,
            "trunk",
            new Map([["trunk", trunk]]),
            params,
            wrongSurface,
          ),
        "does not match host face",
      ),
    );
  });

  test("matches closed-form frustum rails independently across bilateral symmetric and asymmetric pockets", () => {
    function linearFrustumPocket(
      name: string,
      eyeOrigin: AutoMovieVector3Tuple,
      side: 1 | -1,
      baseRadiusMm: number,
    ): IAutoMovieViewPart {
      const stations: number[] = [0, 2, 4, 6, 8, 10];
      const radiusOutline: (sign: 1 | -1) => IAutoMovieViewPart.IOutline = (
        sign: 1 | -1,
      ): IAutoMovieViewPart.IOutline => ({
        knots: stations.map(
          (station: number, i: number): IAutoMovieViewPart.IKnot => ({
            site: `${name}.${sign > 0 ? "pos" : "neg"}.${i}`,
            station,
            value: sign * (baseRadiusMm - station),
          }),
        ),
      });
      return {
        name,
        axis: AutoMovieGeometryViewAxis.straight(
          [eyeOrigin[0], eyeOrigin[1], side * eyeOrigin[2]],
          [0, -side, 0],
          [0, 0, side],
        ),
        stations,
        front: {
          positive: radiusOutline(1),
          negative: radiusOutline(-1),
        },
        side: {
          positive: radiusOutline(1),
          negative: radiusOutline(-1),
        },
        fullness: {
          kind: "shoulder",
          shoulder: constantOutline(
            `${name}.shoulder`,
            stations,
            AutoMovieGeometryViewSection.ELLIPSE,
          ),
        },
        order: 16,
        samples: 64,
      };
    }

    const placed: IHumanEyePlacement = syntheticPlacement();
    const eyeOrigin: AutoMovieVector3Tuple = placed.frames.get("eye")!.origin;
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };
    const base: IHumanEyeConstructionParams = syntheticParams();
    const portParams: IHumanEyeConstructionParams["eyelidPort"] = {
      ...base.eyelidPort,
      columns: 24,
      railScanMm: 0.5,
      pocketArches: {
        tipFilletMm: 0,
        upper: [
          [-7, 0],
          [-3.5, 3.3],
          [0, 4.5],
          [3.5, 3.3],
          [7, 0],
        ],
        lower: [
          [-7, 0],
          [-3.5, -2.6],
          [0, -3.5],
          [3.5, -2.6],
          [7, 0],
        ],
      },
    };

    // Bilateral symmetric linear frustum r(s) = 12 - s on s in [0, 10] mm:
    // cardinal rims lower=3.5, lateral=7.0, upper=4.5, medial=7.0 give exact
    // rails (10 - (12 - r)) / 1000 = (r - 2) / 1000 m.
    const posSym: IAutoMovieViewPart = linearFrustumPocket(
      "eye.pocket",
      eyeOrigin,
      1,
      12,
    );
    const negSym: IAutoMovieViewPart = linearFrustumPocket(
      "eye.pocket.mirror",
      eyeOrigin,
      -1,
      12,
    );
    const symResult: IAutoMovieConstructionNode = attachHumanEyelidPort(
      placed,
      host,
      trunk,
      [posSym, negSym],
      portParams,
    );
    assert.strictEqual(symResult.type, "port");
    const symNeg: IAutoMovieConstructionPort = symResult;
    assert.strictEqual(symNeg.host.type, "port");
    const symPos: IAutoMovieConstructionPort = symNeg.host;
    assert.ok(nclose(symPos.rails![0]!, 0.0015, 1e-11));
    assert.ok(nclose(symPos.rails![6]!, 0.005, 1e-11));
    assert.ok(nclose(symPos.rails![12]!, 0.0025, 1e-11));
    assert.ok(nclose(symPos.rails![18]!, 0.005, 1e-11));
    assert.ok(nclose(symNeg.rails![0]!, 0.0025, 1e-11));
    assert.ok(nclose(symNeg.rails![6]!, 0.005, 1e-11));
    assert.ok(nclose(symNeg.rails![12]!, 0.0015, 1e-11));
    assert.ok(nclose(symNeg.rails![18]!, 0.005, 1e-11));
    for (let i: number = 0; i < 24; ++i) {
      const mirrored: number = (12 - i + 24) % 24;
      assert.ok(nclose(symPos.rails![i]!, symNeg.rails![mirrored]!, 1e-12));
    }

    // Asymmetric negative pocket r(s) = 13 - s must bypass mirror rail reuse
    // and match its independent closed-form rails (r - 3) / 1000 m.
    const negAsym: IAutoMovieViewPart = linearFrustumPocket(
      "eye.pocket.mirror",
      eyeOrigin,
      -1,
      13,
    );
    const asymResult: IAutoMovieConstructionNode = attachHumanEyelidPort(
      placed,
      host,
      trunk,
      [posSym, negAsym],
      portParams,
    );
    assert.strictEqual(asymResult.type, "port");
    const asymNeg: IAutoMovieConstructionPort = asymResult;
    assert.strictEqual(asymNeg.host.type, "port");
    const asymPos: IAutoMovieConstructionPort = asymNeg.host;
    assert.ok(nclose(asymPos.rails![0]!, 0.0015, 1e-11));
    assert.ok(nclose(asymPos.rails![12]!, 0.0025, 1e-11));
    assert.ok(nclose(asymNeg.rails![0]!, 0.0015, 1e-11));
    assert.ok(nclose(asymNeg.rails![6]!, 0.004, 1e-11));
    assert.ok(nclose(asymNeg.rails![12]!, 0.0005, 1e-11));
    assert.ok(nclose(asymNeg.rails![18]!, 0.004, 1e-11));
  });

  test("bounds host jet, pocket wall point, and cached loft evaluations while refusing non-star-shaped rims", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const params: IHumanEyeConstructionParams = syntheticParams();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };
    const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
    cutHumanEyeOrbit(placed, host, "trunk", sources, params);
    const pocket: IAutoMovieViewPart = sources.get("eye.pocket")!;
    const pocketMirror: IAutoMovieViewPart = sources.get("eye.pocket.mirror")!;

    const trunkLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    const primaryLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(pocket);
    const mirrorLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(pocketMirror);
    assert.ok(
      trunkLoft.surface !== null &&
        primaryLoft.surface !== null &&
        mirrorLoft.surface !== null,
    );

    let hostJetCalls: number = 0;
    const rawHostSurface: IAutoMovieSolidSurface = trunkLoft.surface;
    const countedHostSurface: IAutoMovieSolidSurface = {
      ...rawHostSurface,
      jet: (
        station: number,
        phase: number,
      ): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        ++hostJetCalls;
        return rawHostSurface.jet(station, phase);
      },
    };

    let primaryPointCalls: number = 0;
    const firstRoundPrimaryStations: Set<number> = new Set<number>();
    const rawPrimarySurface: IAutoMovieSolidSurface = primaryLoft.surface;
    const countedPrimarySurface: IAutoMovieSolidSurface = {
      ...rawPrimarySurface,
      point: (
        station: number,
        phase: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        if (primaryPointCalls < params.eyelidPort.columns)
          firstRoundPrimaryStations.add(station);
        ++primaryPointCalls;
        return rawPrimarySurface.point!(station, phase);
      },
    };

    let mirrorPointCalls: number = 0;
    const rawMirrorSurface: IAutoMovieSolidSurface = mirrorLoft.surface;
    const countedMirrorSurface: IAutoMovieSolidSurface = {
      ...rawMirrorSurface,
      point: (
        station: number,
        phase: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        ++mirrorPointCalls;
        return rawMirrorSurface.point!(station, phase);
      },
    };

    let pocketFrontReads: number = 0;
    const wrapPocketFront: (part: IAutoMovieViewPart) => IAutoMovieViewPart = (
      part: IAutoMovieViewPart,
    ): IAutoMovieViewPart => {
      const rawFront: IAutoMovieViewPart["front"] = part.front;
      const wrapped: IAutoMovieViewPart = { ...part };
      Object.defineProperty(wrapped, "front", {
        enumerable: true,
        get: (): IAutoMovieViewPart["front"] => {
          ++pocketFrontReads;
          return rawFront;
        },
      });
      return wrapped;
    };
    const countedPocket: IAutoMovieViewPart = wrapPocketFront(pocket);
    const countedMirror: IAutoMovieViewPart = wrapPocketFront(pocketMirror);

    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map([
      [countedPocket, { ...primaryLoft, surface: countedPrimarySurface }],
      [countedMirror, { ...mirrorLoft, surface: countedMirrorSurface }],
    ]);

    const result: IAutoMovieConstructionNode = attachHumanEyelidPort(
      placed,
      host,
      trunk,
      [countedPocket, countedMirror],
      params.eyelidPort,
      countedHostSurface,
      lofts,
    );
    assert.strictEqual(result.type, "port");
    const negativePort: IAutoMovieConstructionPort = result;
    assert.strictEqual(negativePort.host.type, "port");
    const positivePort: IAutoMovieConstructionPort = negativePort.host;
    // Cached pocket lofts are reused with zero front reads and zero re-lofting;
    // warm-started Newton stays well below cold-start (>1000 calls); station-
    // major scanning shares one station across the entire first column sweep;
    // and Brent keeps direct solves low on both pockets without shortcutting.
    assert.strictEqual(lofts.get(countedPocket)?.surface, countedPrimarySurface);
    assert.strictEqual(lofts.get(countedMirror)?.surface, countedMirrorSurface);
    assert.strictEqual(pocketFrontReads, 0);
    assert.strictEqual(firstRoundPrimaryStations.size, 1);
    assert.ok(
      hostJetCalls > 0 && hostJetCalls <= 850,
      `expected warm-started Newton in (0, 850] jet calls, got ${hostJetCalls}`,
    );
    assert.ok(
      primaryPointCalls > 0 && primaryPointCalls <= 500,
      `expected Brent rail solve in (0, 500] primary point calls, got ${primaryPointCalls}`,
    );
    assert.ok(
      mirrorPointCalls > 0 && mirrorPointCalls <= 500,
      `expected Brent rail solve in (0, 500] mirror point calls, got ${mirrorPointCalls}`,
    );
    for (let i: number = 0; i < params.eyelidPort.columns; ++i) {
      const mirrored: number =
        (params.eyelidPort.columns / 2 - i + params.eyelidPort.columns) %
        params.eyelidPort.columns;
      assert.ok(
        nclose(positivePort.rails![i]!, negativePort.rails![mirrored]!, 1e-12),
      );
    }

    // Moving rimCentreMm outside the pocket arch span breaks star-shapedness
    // and must trigger the linear fallback's exact error contract.
    assert.ok(
      throwsError(
        () =>
          attachHumanEyelidPort(
            placed,
            host,
            trunk,
            [pocket, pocketMirror],
            { ...params.eyelidPort, rimCentreMm: [20, 0] },
            rawHostSurface,
            new Map([
              [pocket, primaryLoft],
              [pocketMirror, mirrorLoft],
            ]),
          ),
        "eyelid outline",
      ),
    );
  });

  test("solves external loft surfaces directly when parts and cardinal samples match but an oblique phase is asymmetric", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const params: IHumanEyeConstructionParams = syntheticParams();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };
    const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
    cutHumanEyeOrbit(placed, host, "trunk", sources, params);
    const pocket: IAutoMovieViewPart = sources.get("eye.pocket")!;
    const pocketMirror: IAutoMovieViewPart = sources.get("eye.pocket.mirror")!;
    const trunkLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(trunk);
    const primaryLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(pocket);
    const mirrorLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(pocketMirror);
    assert.ok(
      trunkLoft.surface !== null &&
        primaryLoft.surface !== null &&
        primaryLoft.chain !== null &&
        mirrorLoft.surface !== null &&
        mirrorLoft.chain !== null,
    );

    const eyeOrigin: AutoMovieVector3Tuple = placed.frames.get("eye")!.origin;
    const mirrorOy: number = eyeOrigin[1];
    const mirrorOz: number = -eyeOrigin[2];
    const obliqueScale: number = 1.15;
    const obliquePhase: number = Math.PI / 4; // column k = 3 for columns = 24
    const rawMirrorSurface: IAutoMovieSolidSurface = mirrorLoft.surface;
    const perturbedMirrorSurface: IAutoMovieSolidSurface = {
      ...rawMirrorSurface,
      point: (
        station: number,
        phase: number,
      ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
        const res: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
          rawMirrorSurface.point!(station, phase);
        if (!res.success || Math.abs(phase - obliquePhase) > 1e-9) return res;
        const p: AutoMovieVector3Tuple = res.value;
        return {
          success: true,
          value: [
            p[0],
            mirrorOy + (p[1] - mirrorOy) * obliqueScale,
            mirrorOz + (p[2] - mirrorOz) * obliqueScale,
          ],
        };
      },
    };

    const result: IAutoMovieConstructionNode = attachHumanEyelidPort(
      placed,
      host,
      trunk,
      [pocket, pocketMirror],
      params.eyelidPort,
      trunkLoft.surface,
      new Map([
        [pocket, primaryLoft],
        [pocketMirror, { ...mirrorLoft, surface: perturbedMirrorSurface }],
      ]),
    );
    assert.strictEqual(result.type, "port");
    const negativePort: IAutoMovieConstructionPort = result;
    assert.strictEqual(negativePort.host.type, "port");
    const positivePort: IAutoMovieConstructionPort = negativePort.host;

    // Cardinal phases are untouched and remain mirrored within 1e-11 m.
    for (const k of [0, 6, 12, 18]) {
      const mirrored: number = (12 - k + 24) % 24;
      assert.ok(
        nclose(positivePort.rails![mirrored]!, negativePort.rails![k]!, 1e-11),
      );
    }

    // Oblique column k = 3 (phase pi/4) corresponds to mirrored primary column
    // k = 9 (phase 3*pi/4); the wider perturbed surface crosses the same rim
    // closer to the anterior pole (shorter rail) and satisfies the exact scaled
    // reach equality at its solved root station.
    const positiveRail: number = positivePort.rails![9]!;
    const perturbedRail: number = negativePort.rails![3]!;
    assert.ok(
      perturbedRail < positiveRail - 1e-4,
      `expected perturbed rail (${perturbedRail}) < unperturbed (${positiveRail})`,
    );
    const primaryEnd: number = primaryLoft.chain.layers.at(-1)!.y;
    const mirrorEnd: number = mirrorLoft.chain.layers.at(-1)!.y;
    const primaryRes: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
      primaryLoft.surface.point!(
        primaryEnd - positiveRail * 1000,
        (3 * Math.PI) / 4,
      );
    const mirrorRes: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> =
      rawMirrorSurface.point!(mirrorEnd - perturbedRail * 1000, obliquePhase);
    assert.ok(primaryRes.success && mirrorRes.success);
    const primaryReach: number = Math.hypot(
      primaryRes.value[1] - eyeOrigin[1],
      primaryRes.value[2] - eyeOrigin[2],
    );
    const perturbedReach: number =
      obliqueScale *
      Math.hypot(
        mirrorRes.value[1] - mirrorOy,
        mirrorRes.value[2] - mirrorOz,
      );
    assert.ok(nclose(perturbedReach, primaryReach, 1e-9));
  });

  test("work-count guard: station-major bracket scan and Brent-Dekker bound pocket surface evaluations linearly with columns", () => {
    const placed: IHumanEyePlacement = syntheticPlacement();
    const trunk: IAutoMovieViewPart = syntheticHeadWall(
      AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
      80,
    );
    const host: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk",
      source: "trunk",
    };

    function measureSurfacePointCalls(columns: number): {
      primaryCalls: number;
      mirrorCalls: number;
    } {
      const params: IHumanEyeConstructionParams = syntheticParams({
        eyelidPort: {
          ...syntheticParams().eyelidPort,
          columns,
        },
      });
      const sources: Map<string, IAutoMovieViewPart> = new Map([["trunk", trunk]]);
      cutHumanEyeOrbit(placed, host, "trunk", sources, params);
      const pocket: IAutoMovieViewPart = sources.get("eye.pocket")!;
      const pocketMirror: IAutoMovieViewPart = sources.get("eye.pocket.mirror")!;
      const trunkLoft: IAutoMovieViewLoft.IResult =
        AutoMovieGeometryViewLoft.create(trunk);
      const primaryLoft: IAutoMovieViewLoft.IResult =
        AutoMovieGeometryViewLoft.create(pocket);
      const mirrorLoft: IAutoMovieViewLoft.IResult =
        AutoMovieGeometryViewLoft.create(pocketMirror);
      assert.ok(
        trunkLoft.surface !== null &&
          primaryLoft.surface !== null &&
          mirrorLoft.surface !== null,
      );

      let primaryCalls: number = 0;
      let mirrorCalls: number = 0;
      const rawPrimary: IAutoMovieSolidSurface = primaryLoft.surface;
      const rawMirror: IAutoMovieSolidSurface = mirrorLoft.surface;
      const wrapSurface: (
        raw: IAutoMovieSolidSurface,
        onCall: () => void,
      ) => IAutoMovieSolidSurface = (
        raw: IAutoMovieSolidSurface,
        onCall: () => void,
      ): IAutoMovieSolidSurface => ({
        ...raw,
        point: (
          station: number,
          phase: number,
        ): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> => {
          onCall();
          return raw.point!(station, phase);
        },
      });

      attachHumanEyelidPort(
        placed,
        host,
        trunk,
        [pocket, pocketMirror],
        params.eyelidPort,
        trunkLoft.surface,
        new Map([
          [
            pocket,
            {
              ...primaryLoft,
              surface: wrapSurface(rawPrimary, (): void => {
                ++primaryCalls;
              }),
            },
          ],
          [
            pocketMirror,
            {
              ...mirrorLoft,
              surface: wrapSurface(rawMirror, (): void => {
                ++mirrorCalls;
              }),
            },
          ],
        ]),
      );
      return { primaryCalls, mirrorCalls };
    }

    const c16: { primaryCalls: number; mirrorCalls: number } =
      measureSurfacePointCalls(16);
    const c32: { primaryCalls: number; mirrorCalls: number } =
      measureSurfacePointCalls(32);
    assert.ok(c16.primaryCalls > 0 && c16.mirrorCalls > 0);
    // Doubling column count must scale linearly (<= 2.2x), never quadratically.
    assert.ok(
      c32.primaryCalls <= Math.ceil(c16.primaryCalls * 2.2),
      `expected linear column scaling: c16=${c16.primaryCalls}, c32=${c32.primaryCalls}`,
    );
    assert.ok(
      c32.mirrorCalls <= Math.ceil(c16.mirrorCalls * 2.2),
      `expected linear mirror column scaling: c16=${c16.mirrorCalls}, c32=${c32.mirrorCalls}`,
    );
    // Station-major bracket scan plus Brent-Dekker must stay well under 40 surface
    // evaluations per column (vs naive bisection + per-column scans).
    assert.ok(
      c32.primaryCalls <= 32 * 40,
      `expected <= ${32 * 40} primary surface calls for 32 columns, got ${c32.primaryCalls}`,
    );
  });
});
