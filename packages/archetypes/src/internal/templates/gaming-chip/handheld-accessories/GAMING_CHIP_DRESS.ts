import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";

/** A moulded chip, whose rim stands over the field for its inlay. */
export const GAMING_CHIP_DRESS: readonly IDetailForm.Row[] = [
  [/^chip$/, ROUND_DRESSES.rimmedDisc],
];
