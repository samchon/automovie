import { nclose } from "@automovie/config";
import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { createHumanConstructionClusterCache } from "../../construction-cache/createHumanConstructionClusterCache";
import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import { createSyntheticHumanConstructionParams } from "../../test/skin-rig/createSyntheticHumanConstructionParams";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanPlacingTable } from "../placement/IHumanPlacingTable";
import { placeHumanAssembly } from "../placement/placeHumanAssembly";
import { buildHumanBodyConstruction } from "./buildHumanBodyConstruction";
import { HUMAN_DIGIT_FAN_SAMPLING } from "./HUMAN_DIGIT_FAN_SAMPLING";
import { findHumanDigitValley } from "./findHumanDigitValley";
import { measureHumanDigitRootSection } from "./measureHumanDigitRootSection";

/** Straight circular shafts in a single segment, in millimetres. */
function shafts(): ReturnType<typeof placeHumanAssembly> {
  const chain: IAutoMovieHumanSegmentJoint[] = [{
    name: "base",
    parent: null,
    rotation: HUMAN_SEGMENT_FRAME_IDENTITY,
    offset: [0, 0, 0],
  }];
  const paths: Record<string, string[]> = {};
  const directions: Record<string, IHumanPlacingTable["directions"][string]> = {};
  function shaft(name: string): IAutoMovieHumanConicLoft.IFamily {
    paths[name] = ["start", "end"];
    directions[name + ".up"] = { frame: "base", local: [0, 1, 0] };
    const w: number = Math.SQRT2 - 1;
    return {
      name,
      centres: [[0, 0, 0], [40, 0, 0]],
      up: [0, 1, 0],
      halves: [],
      knots: [0, 20, 40],
      layout: humanConicSectionLimb(0),
      values: [4, 0, 0, 4, -4, 0, 0, -4, w, w, w, w].map(
        (v: number): number[] => [v, v, v],
      ),
    };
  }
  const port: IAutoMovieConstructionPortLoop = {
    centre: { station: 0.01, phase: 0 },
    semi: { stationMetres: 0.001, phaseRadians: 0.1 },
    sense: 1,
  };
  return placeHumanAssembly({
    table: {
      chain,
      points: {
        start: { frame: "base", local: [0, 0, 0] },
        end: { frame: "base", local: [40, 0, 0] },
      },
      paths,
      directions,
    },
    reference: humanSegmentFrameWorld(chain, (): undefined => undefined),
    body: {
      trunk: shaft("column"),
      arm: shaft("lever"),
      hand: shaft("palm"),
      leg: shaft("support"),
      ear: shaft("rim"),
      nose: shaft("bridge"),
      breast: shaft("wall"),
    },
    digits: [],
    nostril: shaft("cut"),
    roots: { arm: [port, port], breast: [port, port], ear: [port, port], nose: port },
    crotchProfile: { knots: [{ alongM: 0.01, depthM: 0.002 }], corner: 1 },
  });
}

test("the shoulder probe stops at the specified wrist and needs no distal registrations", (): void => {
  const placed: ReturnType<typeof placeHumanAssembly> = shafts();
  const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
  for (const side of [1, -1] as const) {
    const armEndMm: number = side === 1 ? 26 : 32;
    const result: ReturnType<typeof buildHumanBodyConstruction> =
      buildHumanBodyConstruction(
        { armEndMm, kneeStationMm: 20, noseRailsMm: [1, 2, 2, 1] },
        placed,
        params.sampling.layerMm,
        side,
        params,
        undefined,
        undefined,
        false,
        undefined,
        false,
      );
    const arm: string = side === 1 ? "lever" : "lever.mirror";
    assert.equal(result.sources.size, 2);
    assert.ok(nclose(result.sources.get(arm)!.stations.at(-1)!, armEndMm, 0));
    assert.ok(nclose(result.sources.get("column")!.stations.at(-1)!, 40, 0));
    assert.equal(result.fills.length, 1);
    assert.ok("anchor" in result.fills[0]!);
    assert.equal(result.fills[0]!.anchor.face, "root." + arm);
    assert.ok(nclose(result.fills[0]!.anchor.phase, side * params.armRoot.foldFill.phase, 0));
  }
});

test("a diametric digit gap crosses a circular ring at the two quadratures", (): void => {
  // Joint midpoints span x. Their plane containing z has equation y = 0.
  const [a, b]: [number, number] = findHumanDigitValley(
    (phase: number): number[] => [0, Math.cos(phase), Math.sin(phase)],
    [[[0, 1, 0], [1, 1, 0]], [[0, -1, 0], [1, -1, 0]]],
    [0, 0, 1],
    HUMAN_DIGIT_FAN_SAMPLING,
  );
  assert.ok(nclose(a, Math.PI / 2, 8 * Number.EPSILON));
  assert.ok(nclose(b, 3 * Math.PI / 2, 8 * Number.EPSILON));
});

test("a coaxial shaft cuts the host plane at its own four millimetre radius", (): void => {
  const placed: ReturnType<typeof placeHumanAssembly> = shafts();
  const section: ReturnType<typeof measureHumanDigitRootSection> =
    measureHumanDigitRootSection(
      placed.body.hand,
      { ...placed.body.arm, centres: [[30, 0, 0], [70, 0, 0]] },
      HUMAN_DIGIT_FAN_SAMPLING,
      8,
    );
  assert.equal(section.loop.length, 8);
  for (const [u, v] of section.loop)
    assert.ok(nclose(Math.hypot(u, v), 4, 64 * Number.EPSILON));
});

for (const cached of [false, true]) {
  test(`a reflected crease uses the original shaft station map (cache ${cached})`, (): void => {
    const input: ReturnType<typeof placeHumanAssembly> = shafts();
    const arm: IAutoMovieHumanConicLoft.IFamily = {
      ...input.body.arm,
      reliefs: [{
        name: "ridge",
        stations: { start: 4, end: 28 },
        phases: { start: 0, end: Math.PI },
        axis: [0, 1, 0],
        rows: 7,
        columns: 7,
        heights: Array.from({ length: 49 }, (_, i: number): number => i === 24 ? 1 : 0),
      }],
    };
    const params: IHumanBodyConstructionParams = createSyntheticHumanConstructionParams();
    const result: ReturnType<typeof buildHumanBodyConstruction> =
      buildHumanBodyConstruction(
        { armEndMm: 32, kneeStationMm: 20, noseRailsMm: [1, 2, 2, 1] },
        { ...input, body: { ...input.body, arm } },
        params.sampling.layerMm,
        -1,
        {
          ...params,
          sampling: {
            ...params.sampling,
            fold: {
              ...params.sampling.fold,
              fine: 2 * params.sampling.fold.phases,
              creases: [{ family: "lever.mirror", stations: [4, 28] }],
            },
          },
        },
        undefined,
        undefined,
        false,
        cached ? createHumanConstructionClusterCache() : undefined,
        false,
      );
    const stations: number[] = result.sources.get("lever.mirror")!.stations;
    assert.ok(nclose(stations[0]!, 0, 0));
    assert.ok(nclose(stations.at(-1)!, 32, 0));
    assert.ok(stations.some((s: number): boolean => s > 4 && s < 28));
  });
}
