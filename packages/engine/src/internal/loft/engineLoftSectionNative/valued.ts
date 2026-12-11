import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewChain,
  IAutoMovieViewSectionField,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { controls } from "./controls";
import { lists } from "./lists";

/** Build a value-only source's chain inputs at constant station jets. */
export function valued(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieGeometryError.IResult<IAutoMovieViewChain.IFieldInput> {
  function lift(v: number): IAutoMovieViewSectionField.IStationJet {
    return [v, 0, 0];
  }
  const quarters: IAutoMovieGeometryError.IResult<(readonly number[][])[] | undefined> = lists(
    inputs.splits,
    inputs.pieces,
  );
  if (!quarters.success) return { ...quarters, value: null };
  if (quarters.value === null)
    return refuseGeometry("surface", "The source has no admitted quarter split lists.");
  return controls(
    inputs.extents.map(lift),
    inputs.shoulders.map(lift),
    inputs.touch?.map(lift),
    quarters.value?.map(
      (list: readonly number[][]): IAutoMovieViewSectionField.IStationJet[][] =>
        list.map((split: number[]): IAutoMovieViewSectionField.IStationJet[] =>
          split.map(lift),
        ),
    ),
  );
}
