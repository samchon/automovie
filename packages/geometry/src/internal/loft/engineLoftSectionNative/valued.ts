import { AutoMovieGeometryLoftSectionNativeOperations } from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieViewChain,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { controls } from "./controls";

const lists = AutoMovieGeometryLoftSectionNativeOperations.lists;

/** Build a value-only source's chain inputs at constant station jets. */
export function valued(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieViewChain.IFieldInput, IAutoMovieGeometryError, null> {
  function lift(v: number): IAutoMovieViewSectionField.IStationJet {
    return [v, 0, 0];
  }
  const quarters: IAutoMovieResult<readonly (readonly number[][])[] | undefined, IAutoMovieGeometryError, null> = lists(
    inputs.splits,
    inputs.pieces,
  );
  if (!quarters.success) return quarters;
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
