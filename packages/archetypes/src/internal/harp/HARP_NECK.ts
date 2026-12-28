import type { IDetailForm } from "../detail-forms/IDetailForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The curved neck of a harp with its bends smoothed and its edges rounded over. */
export const HARP_NECK: IDetailForm.Dress = workedEdge(
  "z",
  [[0, 0.16], [0.05, 0.07], [0.16, 0], [0.84, 0], [0.95, 0.07], [1, 0.16]],
  0.3,
);
