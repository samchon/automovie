import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieConstructionRealization,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { skinSamplingFindings } from "./skinSamplingFindings";

/** Validate declared tessellation budgets before hashing or dispatching a child. */
export function admitSkinConstruction(
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors = skinSamplingFindings(construction, "human.skinPreparation");
  function invalid(path: (string | number)[], expected: string): void {
    errors.push(humanFinding("human.skinPreparation", "range", path, expected, "Invalid construction tolerance."));
  }
  function positive(value: number, path: (string | number)[]): void {
    if (!(value > 0 && Number.isFinite(value))) invalid(path, "a positive finite value");
  }
  function steps(
    data: Pick<IAutoMovieConstructionRealization.IFaceGrid, "stationChord" | "minStationStep" | "maxStationStep">,
    path: (string | number)[],
  ): void {
    for (const key of ["stationChord", "minStationStep", "maxStationStep"] as const)
      if (data[key] !== undefined) positive(data[key], [...path, key]);
    if (data.minStationStep !== undefined && data.maxStationStep !== undefined && data.minStationStep > data.maxStationStep)
      invalid([...path, "maxStationStep"], "a maximum no smaller than the minimum step");
  }
  function grid(data: IAutoMovieConstructionRealization.IFaceGrid, path: (string | number)[]): void {
    steps(data, path);
    if (data.phases !== undefined && (!(data.phases >= 12 && data.phases <= 16384) || data.phases % 4 !== 0))
      invalid([...path, "phases"], "a multiple of four from 12 through 16384");
    if (data.phaseChord !== undefined) positive(data.phaseChord, [...path, "phaseChord"]);
    for (const [i, phase] of data.requiredPhases?.entries() ?? [])
      if (!Number.isFinite(phase)) invalid([...path, "requiredPhases", i], "a finite phase");
    for (const key of ["windows", "phaseWindows"] as const)
      for (const [i, window] of data[key]?.entries() ?? []) {
        const part: (string | number)[] = [...path, key, i];
        if (!Number.isFinite(window.start) || !Number.isFinite(window.end) || window.end <= window.start)
          invalid(part, "a finite increasing interval");
        if ("weight" in window) positive(window.weight, [...part, "weight"]);
        else steps(window, part);
      }
  }
  positive(construction.piecesChord, ["piecesChord"]);
  if (construction.construction !== "cage") {
    for (const [name, chord] of Object.entries(construction.chords ?? {})) positive(chord, ["chords", name]);
    for (const [name, face] of Object.entries(construction.grid ?? {})) grid(face, ["grid", name]);
  }
  for (const [name, face] of Object.entries(construction.eyeGrid ?? {})) grid(face, ["eyeGrid", name]);
  const mouth: typeof construction.mouth = construction.mouth;
  if (mouth) {
    positive(mouth.chord, ["mouth", "chord"]);
    for (const [name, chord] of Object.entries(mouth.chords ?? {})) positive(chord, ["mouth", "chords", name]);
    for (const key of ["collarColumns", "collarRows"] as const) {
      const count: number | undefined = mouth[key];
      if (count !== undefined && (!Number.isSafeInteger(count) || count <= 0 || (key === "collarColumns" && count % 4 !== 0)))
        invalid(["mouth", key], key === "collarColumns" ? "a positive multiple of four" : "a positive integer");
    }
    for (const [name, face] of Object.entries(mouth.grid ?? {})) grid(face, ["mouth", "grid", name]);
    for (const key of ["crownGrid", "gumGrid", "tongueGrid"] as const)
      if (mouth[key]) grid(mouth[key], ["mouth", key]);
  }
  return errors;
}
