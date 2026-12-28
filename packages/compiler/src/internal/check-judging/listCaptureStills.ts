import type { IAutoMovieCaptureRecordDrawnCell } from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import type { ICaptureSelection } from "./ICaptureSelection";
import type { ICaptureSettled } from "./ICaptureSettled";
import { selectCaptureCells } from "./selectCaptureCells";

/** Name each still that a capture check depends on, once and in record order. */
export function listCaptureStills(
  props: AutoMovieCompilerCheckJudging.ICaptureRequest,
): readonly string[] {
  const selected: ICaptureSelection | ICaptureSettled =
    selectCaptureCells(props);
  return selected.type === "settled"
    ? []
    : [
        ...new Set(
          selected.cells.map(
            ({ file }: IAutoMovieCaptureRecordDrawnCell): string => file,
          ),
        ),
      ];
}
