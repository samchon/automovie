import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";
import { block } from "./block";
import { bodies } from "./bodies";

/**
 * A roof that falls away to a gutter along both sides, with ribs over it. A design choice.
 *
 * @param axis The axis along the gutters.
 * @param ribs Places of the ribs along it.
 */
export function crowned(axis: "x" | "z", ribs: readonly number[] = []): IDetailForm.Dress {
  const gutters = [[-0.5, [-0.5, 0.4]], [[0.5, -0.4], 0.5]] as const;
  return bodies(
    { axis, sections: [-0.5, 0.5].map((station) => ({ station, outline: arch(0.2, -0.5, 0.46) })) },
    ...ribs.map((at): ICellDress.IBody => ({
      axis,
      sections: [-0.15, 0.15].map((side) => ({ station: [at, side] as const, outline: arch(0.3, -0.4, 0.5) })),
    })),
    ...gutters.map((edge) => axis === "z"
      ? block([edge, [-0.35, 0], [-0.49, 0.49]], "z")
      : block([[-0.49, 0.49], [-0.35, 0], edge], "x")),
  );
}

/** The roof's section, from its foot over the shoulders to the crown. */
function arch(inset: number, foot: number, top: number): readonly ICellDress.IKnot[] {
  const rise = top - 0.05;
  return [
    { at: [[-0.5, inset], foot], corner: true },
    { at: [[0.5, -inset], foot], corner: true },
    { at: [[0.5, -inset], 0.05], corner: true },
    { at: [0.42, 0.05 + 0.5 * rise] },
    { at: [0.25, 0.05 + 0.85 * rise] },
    { at: [0, top] },
    { at: [-0.25, 0.05 + 0.85 * rise] },
    { at: [-0.42, 0.05 + 0.5 * rise] },
    { at: [[-0.5, inset], 0.05], corner: true },
  ];
}
