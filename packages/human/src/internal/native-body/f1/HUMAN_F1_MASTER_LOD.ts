import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanMasterLodProfile } from "../master-lod/IHumanMasterLodProfile";
import { buildHumanMasterLodGrid } from "../master-lod/buildHumanMasterLodGrid";
import { HUMAN_F1_CHORD_TABLE } from "./HUMAN_F1_CHORD_TABLE";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "./HUMAN_F1_CONSTRUCTION_PARAMS";

const F1_FINGERS: readonly string[] = [
  "finger.thumb",
  "finger.index",
  "finger.middle",
  "finger.ring",
  "finger.pinky",
];

const F1_TOES: readonly string[] = [
  "toe.big",
  "toe.index",
  "toe.middle",
  "toe.ring",
  "toe.little",
];

/**
 * Pure F1 specimen 40k–80k fixed-topology master LOD profile (`#5146`,
 * `#5152`, `#5154`).
 *
 * Analytic conic-loft surfaces, relief nets and every join/port/split/trim
 * operator run at full precision; this preset decouples display tessellation
 * and right-sizes operator band counts to land near ~55k–65k total skinned
 * vertices (hard ceiling <= 100k) while preserving PR #5098 invariants:
 * - `noseColumns` stays at `192` so nostril-cut crossings meet
 *   `AutoMovieSolidClip.CROSSING` (0.01 mm).
 * - `eyelidPort` uses `96 x 12` (~0.68 mm circumferential, ~0.2 mm shelf row
 *   pitch) to hold the 0.05 mm posterior lid-margin clearance and blink seal.
 * - `mouthPort` keeps `64` columns (multiple of 4 for quadrant-mirrored
 *   commissure quad parity and bilabial closure) with 6 graduated lip-collar
 *   rings and 1.5 mm vestibule row pitch.
 * - `trunk` concentrates 96 symmetric phases anteriorly (`2.5x` weight across
 *   `[-pi/3, +pi/3]`). The face interval follows the trunk material map.
 *   The lip and eye intervals use its mapped widths around the current ports.
 * - `mouth` crowns, gums and tongue decouple from `HUMAN_CROWN_SAMPLES` (64,
 *   retained for occlusion hulls) to `24 / 32 / 40` display phases at
 *   `0.0002 m` chord.
 *
 * Provisional status: single-specimen `ESTIMATE` calibrated on F1's surface
 * dimensions and feature windows; successor population LOD laws should derive
 * phase counts and station windows from local principal curvature radii.
 */
export const HUMAN_F1_MASTER_LOD: IHumanMasterLodProfile = {
  construction: {
    ...HUMAN_F1_CONSTRUCTION_PARAMS,
    crotch: {
      ...HUMAN_F1_CONSTRUCTION_PARAMS.crotch,
      thighColumns: 72,
      bandRows: 10,
    },
    bands: {
      ...HUMAN_F1_CONSTRUCTION_PARAMS.bands,
      defaultBand: { count: 64, rows: 6 },
      thighColumns: 72,
      // Held at 64 so mammary.breast circumferential pitch (~4.7 mm) keeps
      // breastFanFill's 4 mm thin-plate fairing radius populated cleanly.
      shoulderColumns: 64,
      // Preserved at 192 so nostril-cut crossings satisfy AutoMovieSolidClip.CROSSING (0.01 mm).
      noseColumns: HUMAN_F1_CONSTRUCTION_PARAMS.bands.noseColumns,
      wrist: {
        railMm: HUMAN_F1_CONSTRUCTION_PARAMS.bands.wrist.railMm,
        count: 48,
        rows: 6,
      },
      earPort: {
        rail: HUMAN_F1_CONSTRUCTION_PARAMS.bands.earPort.rail,
        columns: 48,
        rows: 6,
      },
      armRoot: { columns: 72, rows: 10 },
      digitRoot: {
        finger: { columns: 36, rows: 5 },
        toe: { columns: 28, rows: 4 },
      },
      eyelidPort: { columns: 96, rows: 12 },
      mouthPort: {
        columns: 64,
        rowStepMm: 1.5,
        collarMm: [0.15, 0.35, 0.7, 1.2, 2.0, 3.2],
      },
    },
    nostril: {
      ...HUMAN_F1_CONSTRUCTION_PARAMS.nostril,
      blend: { count: 64, rows: 6 },
    },
  },
  chord: 0.001,
  chords: HUMAN_F1_CHORD_TABLE,
  grid: buildHumanMasterLodGrid(
    {
      trunk: {
        stationChord: 0.004,
        minStationStep: 0.008,
        maxStationStep: 0.024,
        phases: 96,
        phaseWindows: [
          { start: 0, end: Math.PI / 3, weight: 2.5 },
          { start: 2 * Math.PI - Math.PI / 3, end: 2 * Math.PI, weight: 2.5 },
        ],
        windows: [
          {
            start: 0.69,
            end: 0.835,
            stationChord: 0.0006,
            minStationStep: 0.002,
            maxStationStep: 0.006,
          },
          {
            ports: ["mouth.sac"],
            start: 0.722,
            end: 0.758,
            stationChord: 0.00025,
            minStationStep: 0.001,
            maxStationStep: 0.003,
          },
          {
            ports: ["eye.pocket", "eye.pocket.mirror"],
            start: 0.784,
            end: 0.83,
            stationChord: 0.00025,
            minStationStep: 0.0012,
            maxStationStep: 0.0035,
          },
        ],
      },
      arm: {
        stationChord: 0.0025,
        minStationStep: 0.008,
        maxStationStep: 0.022,
        phases: 28,
      },
      hand: {
        stationChord: 0.0015,
        minStationStep: 0.004,
        maxStationStep: 0.012,
        phases: 28,
      },
      leg: {
        stationChord: 0.003,
        minStationStep: 0.01,
        maxStationStep: 0.026,
        phases: 32,
      },
      finger: {
        stationChord: 0.0006,
        minStationStep: 0.003,
        maxStationStep: 0.008,
        phases: 20,
      },
      toe: {
        stationChord: 0.0006,
        minStationStep: 0.003,
        maxStationStep: 0.008,
        phases: 16,
      },
      ear: {
        stationChord: 0.0008,
        minStationStep: 0.0015,
        maxStationStep: 0.005,
        phases: 40,
      },
      breast: {
        stationChord: 0.0015,
        minStationStep: 0.002,
        maxStationStep: 0.008,
        phases: 32,
      },
      nose: {
        stationChord: 0.0006,
        minStationStep: 0.001,
        maxStationStep: 0.0035,
        phases: 32,
      },
      nostril: {
        stationChord: 0.0005,
        minStationStep: 0.0008,
        maxStationStep: 0.0025,
        phases: 24,
      },
      mouthSac: {
        stationChord: 0.0006,
        minStationStep: 0.0015,
        maxStationStep: 0.005,
        phases: 48,
      },
      eyePocket: {
        stationChord: 0.0006,
        minStationStep: 0.0015,
        maxStationStep: 0.005,
        phases: 32,
      },
    },
    F1_FINGERS,
    F1_TOES,
  ),
  eyeChord: 0.001,
  eyeGrid: new Map<string, IAutoMovieConstructionRealization.IFaceGrid>([
    [
      "eye.globe",
      {
        stationChord: 0.0002,
        minStationStep: 0.0012,
        maxStationStep: 0.003,
        phases: 48,
      },
    ],
  ]),
  mouth: {
    chord: 0.0002,
    collarColumns: 24,
    collarRows: 4,
    crownGrid: {
      stationChord: 0.0002,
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
  },
};
