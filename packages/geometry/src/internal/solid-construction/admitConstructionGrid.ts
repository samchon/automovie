import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Validate the root chord, then each override and face grid in map order.
 * Compare bounds only after both operands pass their own checks. All lengths
 * are in metres and the phase windows are in radians. Record exactly which
 * faces will need chord probes while visiting those fields for admission.
 */
export function admitConstructionGrid(
  props: Pick<IAutoMovieConstructionRealization.IProps, "chord" | "chords" | "grid">,
): IAutoMovieResult<ReadonlySet<string> | undefined, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  let probes: Set<string> | undefined;
  function report(path: string, value: unknown, reason: string): void {
    errors.push(...refuseGeometry(
      "construction",
      `realizeAutoMovieConstruction: ${reason}`,
      { path, value },
    ).errors);
  }
  function positive(
    path: string,
    value: number | undefined,
    label: string,
  ): boolean {
    if (value === undefined || !Number.isFinite(value))
      report(path, value, `${label} is not finite`);
    else if (value <= 0) report(path, value, `${label} is not positive`);
    else return true;
    return false;
  }
  function interval(
    path: string,
    window: IAutoMovieConstructionRealization.IFaceGridWindow | IAutoMovieConstructionRealization.IFacePhaseWindow,
    label: string,
  ): void {
    const { start, end } = window;
    if (!Number.isFinite(start))
      report(`${path}.start`, start, `${label} start is not finite`);
    if (!Number.isFinite(end))
      report(`${path}.end`, end, `${label} end is not finite`);
    if (Number.isFinite(start) && Number.isFinite(end) && end <= start)
      report(path, window, `${label} requires end > start`);
  }
  function steps(
    path: string,
    spec: IAutoMovieConstructionRealization.IFaceGrid | IAutoMovieConstructionRealization.IFaceGridWindow,
    face: string,
    index?: number,
  ): void {
    const label: string = index === undefined ? "grid" : `grid window ${index}`;
    const { stationChord, minStationStep: low, maxStationStep: high } = spec;
    if (stationChord !== undefined || index !== undefined) {
      (probes ??= new Set()).add(face);
      positive(
        `${path}.stationChord`,
        stationChord,
        `${label} stationChord ${stationChord} m for face ${face}`,
      );
    }
    const validLow: number | undefined = low !== undefined &&
      positive(`${path}.minStationStep`, low, `${label} minStationStep ${low} m for face ${face}`) ? low : undefined;
    const validHigh: number | undefined = high !== undefined &&
      positive(`${path}.maxStationStep`, high, `${label} maxStationStep ${high} m for face ${face}`) ? high : undefined;
    if (
      validLow !== undefined &&
      validHigh !== undefined &&
      validLow > validHigh
    )
      report(
        path,
        index === undefined ? { minStationStep: low, maxStationStep: high } : spec,
        index === undefined
          ? `grid minStationStep ${low} m exceeds maxStationStep ${high} m for face ${face}`
          : `grid window ${index} minStationStep exceeds maxStationStep on face ${face}`,
      );
  }
  const { chord, chords, grid } = props;
  positive("$input.chord", chord, `chord ${chord} m`);
  if (chords !== undefined)
    for (const [face, value] of chords)
      positive(`$input.chords.${face}`, value, `chord ${value} m for face ${face}`);
  if (grid !== undefined)
    for (const [face, spec] of grid) {
      const path: string = `$input.grid.${face}`;
      steps(path, spec, face);
      const { phases, windows, phaseWindows } = spec;
      if (spec.phaseChord !== undefined && phases !== undefined)
        (probes ??= new Set()).add(face);
      if (spec.phaseChord !== undefined)
        positive(`${path}.phaseChord`, spec.phaseChord, `grid phaseChord ${spec.phaseChord} m for face ${face}`);
      if (spec.requiredPhases !== undefined)
        for (const [i, v] of spec.requiredPhases.entries())
          if (!Number.isFinite(v))
            report(`${path}.requiredPhases[${i}]`, v, `grid meridian ${i} on face ${face} is not finite`);
      if (phases !== undefined && (
        !Number.isInteger(phases) ||
          phases < 12 ||
          phases > 16384 ||
          phases % 4 !== 0
      ))
        report(
          `${path}.phases`, phases,
          `grid phases ${phases} for face ${face} must be an integer multiple of 4 between 12 and 16384`,
        );
      if (windows !== undefined)
        for (const [i, window] of windows.entries()) {
          const key: string = `${path}.windows[${i}]`;
          interval(key, window, `grid window ${i} on face ${face}`);
          steps(key, window, face, i);
        }
      if (phaseWindows !== undefined)
        for (const [i, window] of phaseWindows.entries()) {
          const key: string = `${path}.phaseWindows[${i}]`;
          interval(key, window, `grid phaseWindow ${i} on face ${face}`);
          const weight: number = window.weight;
          positive(
            `${key}.weight`,
            weight,
            `grid phaseWindow ${i} weight ${weight} on face ${face}`,
          );
        }
    }
  return errors.length === 0
    ? { success: true, value: probes }
    : { success: false, value: null, errors };
}
