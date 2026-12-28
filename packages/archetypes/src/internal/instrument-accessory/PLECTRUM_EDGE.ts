import type { IDetailForm } from "../detail-forms/IDetailForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The edge of a plectrum: round corners, thinned toward the edge on both faces. */
export const PLECTRUM_EDGE: IDetailForm.Dress = workedEdge(
  "x",
  [[0, 0.0144], [0.18, 0.004], [0.4, 0], [0.6, 0], [0.82, 0.004], [1, 0.0144]],
  0.12,
);
