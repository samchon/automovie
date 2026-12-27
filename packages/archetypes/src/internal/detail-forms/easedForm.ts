import type { IDetailForm } from "./IDetailForm";

/** A box whose edges are cut back by a share of its shortest side. */
export function easedForm(share: number): IDetailForm.Dress {
  return {
    type: "finish",
    bodies: [
      { form: { type: "block", unit: "shortest", edge: 2 * share, cut: true } },
    ],
  };
}
