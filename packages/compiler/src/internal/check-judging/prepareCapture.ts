import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import { judgeCapture } from "./judgeCapture";
import { listCaptureStills } from "./listCaptureStills";
import { selectCaptureCells } from "./selectCaptureCells";

/** Keep one observation while the caller reads the selected stills. */
export function prepareCapture(
  props: AutoMovieCompilerCheckJudging.ICaptureRequest,
): AutoMovieCompilerCheckJudging.IPreparedCapture {
  const selected = selectCaptureCells(props);
  return {
    stills: listCaptureStills(props, selected),
    judge: (digests) => judgeCapture({ check: props.check, record: props.record, digests }, selected),
  };
}
