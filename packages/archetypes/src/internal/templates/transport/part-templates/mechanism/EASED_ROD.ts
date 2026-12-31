import type { IDetailForm } from "../../detail-forms/IDetailForm";
import { turnedForm } from "../../detail-forms/turnedForm";

/** A turned solid rod or disc whose ends are broken in normalized height shares, safe at any aspect ratio. */
export const EASED_ROD: IDetailForm.Dress = turnedForm([
  [0.86, 0],
  [0.96, 0.03],
  [1, 0.08],
  [1, 0.92],
  [0.96, 0.97],
  [0.86, 1],
]);
