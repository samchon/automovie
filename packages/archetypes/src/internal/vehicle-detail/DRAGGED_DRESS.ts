import type { IDetailForm } from "../detail-forms/IDetailForm";
import { BODY_DRESS } from "./BODY_DRESS";
import { TIMBER_DRESS } from "./TIMBER_DRESS";

/** What a plough, a harrow, a log and a sledge show in high detail. */
export const DRAGGED_DRESS: readonly IDetailForm.Row[] = [
  [/^share$/, TIMBER_DRESS.share],
  [/^mouldboard$/, TIMBER_DRESS.mouldboard],
  [/^beam$/, TIMBER_DRESS.poleFromTip],
  [/^handle-/, TIMBER_DRESS.handle],
  [/^tine-/, TIMBER_DRESS.tine],
  [/^log$/, TIMBER_DRESS.trunk],
  [/^bed$/, BODY_DRESS.grooved],
  [/^runner-/, TIMBER_DRESS.runner],
  [/^(standard|frame-.*|support-.*)$/, TIMBER_DRESS.beam],
];
