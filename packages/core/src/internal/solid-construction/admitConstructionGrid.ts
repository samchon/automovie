import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/**
 * Largest circumferential phase count admitted for a face display grid
 * (multiple of 4, safely below V8 array length limits).
 */
const MAX_GRID_PHASES: number = 16384;

/**
 * Admit optional per-face chord overrides and display-grid tessellation
 * budgets before realization starts.
 *
 * Refuses nonpositive chord tolerances, invalid phase counts (must be an
 * integer multiple of 4 in `[12, 16384]`), nonpositive or inverted station step
 * bounds, and malformed station or phase windows with the same construction
 * refusal contract as `props.chord`.
 */
export function admitConstructionGrid(
  chords: ReadonlyMap<string, number> | undefined,
  grid: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid> | undefined,
): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
  if (chords !== undefined) {
    for (const [face, value] of chords) {
      if (value <= 0)
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: chord ${value} m for face ${face} is not positive`,
          { path: `$input.chords.${face}`, value },
        );
    }
  }
  if (grid !== undefined) {
    for (const [face, spec] of grid) {
      if (spec.stationChord !== undefined && spec.stationChord <= 0)
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: grid stationChord ${spec.stationChord} m for face ${face} is not positive`,
          { path: `$input.grid.${face}.stationChord`, value: spec.stationChord },
        );
      if (spec.minStationStep !== undefined && spec.minStationStep <= 0)
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: grid minStationStep ${spec.minStationStep} m for face ${face} is not positive`,
          {
            path: `$input.grid.${face}.minStationStep`,
            value: spec.minStationStep,
          },
        );
      if (spec.maxStationStep !== undefined && spec.maxStationStep <= 0)
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: grid maxStationStep ${spec.maxStationStep} m for face ${face} is not positive`,
          {
            path: `$input.grid.${face}.maxStationStep`,
            value: spec.maxStationStep,
          },
        );
      if (
        spec.minStationStep !== undefined &&
        spec.maxStationStep !== undefined &&
        spec.minStationStep > spec.maxStationStep
      )
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: grid minStationStep ${spec.minStationStep} m exceeds maxStationStep ${spec.maxStationStep} m for face ${face}`,
          {
            path: `$input.grid.${face}`,
            value: {
              minStationStep: spec.minStationStep,
              maxStationStep: spec.maxStationStep,
            },
          },
        );
      if (
        spec.phases !== undefined &&
        (!Number.isInteger(spec.phases) ||
          spec.phases < 12 ||
          spec.phases > MAX_GRID_PHASES ||
          spec.phases % 4 !== 0)
      )
        return refuseGeometry(
          "construction",
          `realizeAutoMovieConstruction: grid phases ${spec.phases} for face ${face} must be an integer multiple of 4 between 12 and ${MAX_GRID_PHASES}`,
          { path: `$input.grid.${face}.phases`, value: spec.phases },
        );
      if (spec.windows !== undefined) {
        for (let i: number = 0; i < spec.windows.length; ++i) {
          const w: IAutoMovieConstructionRealization.IFaceGridWindow =
            spec.windows[i]!;
          if (!(w.end > w.start))
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid window ${i} on face ${face} requires end > start`,
              { path: `$input.grid.${face}.windows[${i}]`, value: w },
            );
          if (w.stationChord <= 0)
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid window ${i} stationChord ${w.stationChord} m on face ${face} is not positive`,
              {
                path: `$input.grid.${face}.windows[${i}].stationChord`,
                value: w.stationChord,
              },
            );
          if (w.minStationStep !== undefined && w.minStationStep <= 0)
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid window ${i} minStationStep ${w.minStationStep} m on face ${face} is not positive`,
              {
                path: `$input.grid.${face}.windows[${i}].minStationStep`,
                value: w.minStationStep,
              },
            );
          if (w.maxStationStep !== undefined && w.maxStationStep <= 0)
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid window ${i} maxStationStep ${w.maxStationStep} m on face ${face} is not positive`,
              {
                path: `$input.grid.${face}.windows[${i}].maxStationStep`,
                value: w.maxStationStep,
              },
            );
          if (
            w.minStationStep !== undefined &&
            w.maxStationStep !== undefined &&
            w.minStationStep > w.maxStationStep
          )
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid window ${i} minStationStep exceeds maxStationStep on face ${face}`,
              { path: `$input.grid.${face}.windows[${i}]`, value: w },
            );
        }
      }
      if (spec.phaseWindows !== undefined) {
        for (let i: number = 0; i < spec.phaseWindows.length; ++i) {
          const pw: IAutoMovieConstructionRealization.IFacePhaseWindow =
            spec.phaseWindows[i]!;
          if (!(pw.end > pw.start))
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid phaseWindow ${i} on face ${face} requires end > start`,
              { path: `$input.grid.${face}.phaseWindows[${i}]`, value: pw },
            );
          if (pw.weight <= 0)
            return refuseGeometry(
              "construction",
              `realizeAutoMovieConstruction: grid phaseWindow ${i} weight ${pw.weight} on face ${face} is not positive`,
              {
                path: `$input.grid.${face}.phaseWindows[${i}].weight`,
                value: pw.weight,
              },
            );
        }
      }
    }
  }
  return { success: true, value: null };
}
