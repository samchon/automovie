import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";
import type { IHumanArmRootChordsResult } from "./IHumanArmRootChordsResult";
import { buildHumanArmRootChords } from "./buildHumanArmRootChords";

/**
 * Resolve only the active sampling counts and one profile for both shoulders.
 * The buried section is part of the arm. The fill addresses the traced seam.
 */
export function prepareHumanArmJoin(
  root: IHumanBodyConstructionParams["armRoot"],
  override?: IHumanBodyConstructionParams["bands"]["armRoot"],
): IHumanArmRootChordsResult & {
  columns: number;
  rows: number;
  layer: number;
  foldFill: IHumanBodyConstructionParams["armRoot"]["foldFill"];
} {
  const columns: number = override?.columns ?? root.columns;
  const rows: number = override?.rows ?? root.rows;
  const { layer, foldFill }: typeof root = root;
  if (!Number.isFinite(layer) || layer <= 0)
    throw new Error("arm layer pitch must be finite and positive");
  if (
    !Number.isSafeInteger(columns) || columns < 1 ||
    !Number.isSafeInteger(rows) || rows < 1 ||
    rows * columns > 0xffff_ffff
  )
    throw new Error("invalid arm band dimensions");
  if (!(foldFill.stationShare >= 0 && foldFill.stationShare <= 1) ||
      !Number.isFinite(foldFill.phase) ||
      !(foldFill.radiusMm > 0 && Number.isFinite(foldFill.radiusMm)))
    throw new Error("invalid shoulder fold fill");
  // Each side stores one JS array of exactly sampleCount entries.
  if (root.chords.sampleCount > 0xffff_ffff)
    throw new Error("arm root sampleCount exceeds array capacity");
  const profile: IHumanArmRootChordsResult = buildHumanArmRootChords(
    root.chords,
  );
  for (const values of [profile.chords, profile.hostChords])
    for (const width of values)
      if (!(width > 0 && Number.isFinite(width)))
        throw new Error("invalid resolved arm chord");
  return { ...profile, columns, rows, layer, foldFill };
}
