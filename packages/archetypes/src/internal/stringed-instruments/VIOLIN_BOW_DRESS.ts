import type { IDetailForm } from "../detail-forms/IDetailForm";
import { STRINGED_DRESS } from "./STRINGED_DRESS";

/** What high detail shows of a violin's bow. Its hair is one flat ribbon as it is. */
export const VIOLIN_BOW_DRESS: readonly IDetailForm.Row[] = [
  [/^stick$/, STRINGED_DRESS.bowStick],
  [/^frog$/, STRINGED_DRESS.violinFrog],
  [/^head$/, STRINGED_DRESS.bowHead],
];
