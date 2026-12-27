import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanGirths } from "./IHumanGirths";
import { formHumanDigit } from "./formHumanDigit";
import { measureHumanLimb } from "./measureHumanLimb";

/**
 * Form of a digit with the person's own girth of it where a ring sits.
 *
 * ESTIMATE: a digit that is thicker there than the usual one is so by the same share over its
 * whole length.
 *
 * @param own Millimetres, absent where it was not taken.
 */
export function sizeHumanDigit(
  form: IHumanDigitForm,
  body: Partial<IHumanGirths>,
  own: number | undefined,
): IHumanDigitForm {
  if (own === undefined || form.ring === undefined) return form;
  return formHumanDigit(form.skin, {
    ...form,
    girth: own / measureHumanLimb(form.skin, body).girths[form.ring]!,
  });
}
