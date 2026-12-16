import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";

/**
 * Create a universal synthetic body-construction parameter preset for tests.
 *
 * Uses invented values with no specimen provenance so unit and integration
 * suites exercise pre-realization spec hashing and skin archive transport
 * without importing F1 presets.
 */
export function createSyntheticHumanConstructionParams(): IHumanBodyConstructionParams {
  return {
    head: {
      eye: {
        globeDiameterMm: 24,
        apexRecessionMm: 0,
        equatorRecessionMm: 0,
        posteriorRecessionMm: 0,
        limbalWidthMm: 2,
        visibleCapAdvanceMm: 0,
        capBlendMm: 4,
        conjunctivalGapMm: 0.25,
        eyelidPort: {
          referenceCanthalSpanMm: 24,
          rimCentreMm: [0, 0],
          columns: 32,
          rows: 8,
          railScanMm: 0.5,
          hostArches: {
            upper: [[-12, 0], [0, 4], [12, 0]],
            lower: [[-12, 0], [0, -4], [12, 0]],
            tipFilletMm: 0.5,
          },
        },
      },
      mouth: {
        sex: 0,
        mentonStationMm: 0,
        contactSamples: 8,
        valleyReachMm: 5,
        sac: {
          stepMm: 0.5,
          shoulder: 0.7,
          domeClearanceMm: 2,
          domeShares: [1, 0.5, 0.25, 0.125],
          archStepMm: 2,
          order: 16,
          samples: 64,
        },
        port: { rails: 32, columns: 48, collarMm: [0.25, 0.5, 1, 2, 3] },
        partStepMm: 1,
        partChordMm: 0.2,
      },
    },
    armRoot: {
      chords: {
        baseChordsMm: [4, 5, 6, 5],
        sampleCount: 32,
        foldWindow: { centreRad: 0, reachRad: 0.7, falloffRad: 0.2 },
        returnWindow: { centreRad: Math.PI, reachRad: 1, falloffRad: 0.3 },
        armFoldAttenuation: 0.2,
        armReturnAttenuation: 0.1,
        trunkFoldExpansion: 0.25,
      },
      foldFill: { stationShare: 0.5, phase: 0.1, radiusMm: 10 },
      layer: 1,
      columns: 96,
      rows: 12,
    },
    thighSeparation: {
      clearanceMm: 1,
      smoothingRadiusMm: 2,
      angularSamples: 64,
      refinementTolerance: 1e-7,
    },
    digitRoots: {
      arm: [],
      leg: [{ digit: "ray", chords: [1, 2, 3, 4] }],
    },
    nails: {
      rows: [
        {
          digit: "ray",
          segment: "distal",
          hand: false,
          proportions: {
            width: 0.7,
            aspect: 0.9,
            radius: 0.65,
            thickness: 0.45,
            fold: 0.45,
            lunula: 1,
            wrap: 0.45,
          },
        },
      ],
      chordMm: 0.2,
      rollPriorSpreadRad: 0.1,
      skinSampling: {
        stationStepMm: 0.5,
        phaseSamples: 72,
        beforeJointMm: 2,
      },
      solver: {
        skinFitRmsMm: 0.12,
        netCellPerRampHalf: 0.5,
        bedDepthOverFold: 0,
        rampHalfOverFold: 2,
        ringSamples: 180,
        bedFrameStations: 9,
      },
    },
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
      noseProfiles: [
        { knots: [[0.5, 0.004]], start: 0.1, end: 0.4, transition: 0.05 },
      ],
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
}
