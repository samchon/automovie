import type { IDetailForm } from "./IDetailForm";

/** Whether a dress shows a form of a kind, also within its pieces. */
export function dressHasForm(
  { bodies }: IDetailForm.Dress,
  is: (form: IDetailForm.Dress["bodies"][number]["form"]) => boolean,
): boolean {
  return bodies.some(
    ({ form }) => is(form) || (form.type === "finish" && dressHasForm(form, is)),
  );
}
