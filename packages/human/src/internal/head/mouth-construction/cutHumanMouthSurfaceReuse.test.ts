import {
  AutoMovieCoreViewAxis,
  AutoMovieCoreViewLoft,
  AutoMovieCoreViewSection,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPlacement } from "./IHumanMouthPlacement";
import { cutHumanMouth } from "./cutHumanMouth";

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
    axis: AutoMovieCoreViewAxis.straight([0, FLOOR, 0], [1, 0, 0], [0, 0, 1]),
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
        [0, AutoMovieCoreViewSection.ELLIPSE],
        [top, AutoMovieCoreViewSection.ELLIPSE],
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
  test("reuses a supplied hostSurface bit-identically with zero extra trunk lofting and refuses mismatched names", (): void => {
    const trunk: IAutoMovieViewPart = syntheticFace();
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieCoreViewLoft.create(trunk);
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
});
