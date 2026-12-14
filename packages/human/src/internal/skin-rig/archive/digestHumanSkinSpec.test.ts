import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";
import { digestHumanSkinSpec } from "./digestHumanSkinSpec";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";

/**
 * A synthetic universal parameter preset: invented values with no specimen
 * provenance, present only so the spec digest has realistic JSON content.
 */
const PARAMS: IHumanBodyConstructionParams = {
  crotch: {
    profile: {
      knots: [
        { alongM: 0, depthM: 0.01 },
        { alongM: 0.05, depthM: 0.03 },
        { alongM: 0.1, depthM: 0.008 },
      ],
      corner: 0.7,
    },
    hostCutRiseMm: 4,
    hostCutOriginPhaseRad: 0.2,
    thighColumns: 24,
    bandRows: 5,
    legRailMm: 12,
    groinFineStationMm: 700,
    groinLayerMm: 2,
  },
  sampling: {
    layerMm: 4,
    webLayerMm: 1,
    groinStationMm: 700,
    groinLayerMm: 2,
    crownStationMm: 860,
    trunkFaceLayers: [
      [500, 700, 2],
      [700, 860, 4],
    ],
    trunkPhaseRad: 0.1,
    netLayerRows: { neck: 3, cheek: 4 },
    nosePhaseRad: 0.05,
    digitLayerMm: 1,
    digitTurnRad: 0.4,
    digitPitchMm: 2,
    fingerBlendShare: 0.5,
    phaseTurnRad: { arm: 0.3, leg: 0.2 },
    breastLayerMm: 2,
    breastPitchMm: 6,
    fold: {
      sagitta: 0.4,
      least: 0.1,
      phases: 8,
      turn: 0.5,
      fine: 0.25,
      creases: [{ family: "thigh", stations: [640, 700] }],
    },
  },
  bands: {
    defaultBand: { count: 24, rows: 5 },
    thighColumns: 24,
    shoulderColumns: 20,
    noseColumns: 12,
    railMm: { arm: 10, leg: 12, breast: 8 },
    wrist: { railMm: 6, count: 16, rows: 4 },
    earPort: { rail: 4, columns: 10, rows: 3 },
    shoulderContactPortMarginMm: 2,
    breastFanFill: { stationShare: 0.5, phase: 0.3, radiusMm: 30 },
    noseProfiles: [{ knots: [[0.5, 0.004]], start: 0.1, end: 0.4, transition: 0.05 }],
    nosePortRetreat: {
      sillFadeExcess: 0.1,
      fullRetreatExcess: 0.4,
      maxRetreatMm: 1.5,
    },
  },
  nostril: {
    rimMm: 0.6,
    drawInMm: 0.4,
    maxLeadShare: 0.7,
    layerMm: 0.5,
    mouthStationMm: 760,
    spreadMm: 3,
    blend: { count: 10, rows: 3 },
    searchSeed: { phase: 0.2, from: 0.1, to: 0.9 },
    tolerance: 1e-6,
    grazing: 0.02,
  },
  legacyPorts: {
    armscyeMarginMm: 3,
    armpitDropMm: 8,
    armpitRoundMm: 6,
    armpitSinkMm: 2,
    breastChestMm: [40, 60],
    noseMarginMm: 2,
    noseSubnasalMm: 3,
  },
};

const SPEC: IHumanSkinPreparationSpec = {
  revision: "specimen",
  skeletonId: "human-realistic",
  chord: 0.001,
  piecesChord: 0.001,
  method: "linear",
  correctives: true,
  contact: true,
  bodyRig: true,
  construction: PARAMS,
};

describe("digestHumanSkinSpec", (): void => {
  /**
   * @evidence contracts/development/testing.md#behavioral-verification Recomputes the digest on rebuilt documents and on reordered records.
   * @evidence contracts/development/testing.md#independent-expectations Record key order cannot move content, as digestSkinArgument sorts keys.
   */
  test("keys one spec deterministically and independent of key order", (): void => {
    const identity: string = digestHumanSkinSpec(SPEC);
    assert.match(identity, /^sha256:[0-9a-f]{64}$/u);
    assert.equal(digestHumanSkinSpec({ ...SPEC }), identity);
    assert.equal(
      digestHumanSkinSpec({
        construction: PARAMS,
        bodyRig: true,
        contact: true,
        correctives: true,
        method: "linear",
        piecesChord: 0.001,
        chord: 0.001,
        skeletonId: "human-realistic",
        revision: "specimen",
      }),
      identity,
    );
    // A false flag prepares the same skin as an absent flag: both normalize
    // out of the digest, while a true flag names the driven rig.
    const untrue: IHumanSkinPreparationSpec = { ...SPEC, bodyRig: false };
    assert.equal(
      digestHumanSkinSpec(untrue),
      digestHumanSkinSpec({ ...untrue, bodyRig: undefined }),
    );
    assert.notEqual(digestHumanSkinSpec(untrue), identity);
  });

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Mutates one spec field at a time, including nested parameter content.
   * @evidence contracts/development/testing.md#independent-expectations Every parameter, chord, level-of-detail and flag can change preparation independently, so each must invalidate the archive.
   */
  test("invalidates on any parameter, chord, flag or revision change", (): void => {
    const identity: string = digestHumanSkinSpec(SPEC);
    const variants: IHumanSkinPreparationSpec[] = [
      { ...SPEC, revision: "specimen.mirror" },
      { ...SPEC, skeletonId: "another" },
      { ...SPEC, chord: 0.002 },
      { ...SPEC, piecesChord: 0.002 },
      { ...SPEC, method: "dual-quaternion" },
      { ...SPEC, correctives: false },
      { ...SPEC, contact: false },
      { ...SPEC, bodyRig: false },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          sampling: { ...PARAMS.sampling, layerMm: PARAMS.sampling.layerMm * 2 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          crotch: { ...PARAMS.crotch, thighColumns: PARAMS.crotch.thighColumns + 1 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          bands: {
            ...PARAMS.bands,
            railMm: { ...PARAMS.bands.railMm, arm: PARAMS.bands.railMm.arm + 1 },
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          nostril: { ...PARAMS.nostril, rimMm: PARAMS.nostril.rimMm + 0.1 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          legacyPorts: {
            ...PARAMS.legacyPorts,
            armpitDropMm: PARAMS.legacyPorts.armpitDropMm + 1,
          },
        },
      },
    ];
    for (const variant of variants)
      assert.notEqual(digestHumanSkinSpec(variant), identity);
  });
});
