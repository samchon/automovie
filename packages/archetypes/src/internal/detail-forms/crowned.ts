import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";
import { block } from "./block";
import { bodies } from "./bodies";
import { cutOut } from "./cutOut";

/** Cosine and sine of every fifteenth degree of a quarter circle. */
const QUARTER = [
  [1, 0],
  [0.965926, 0.258819],
  [0.866025, 0.5],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0.5, 0.866025],
  [0.258819, 0.965926],
  [0, 1],
] as const;

/**
 * A roof that falls away to a gutter along both sides, with ribs over it. A design choice.
 *
 * @param axis The axis along the gutters.
 * @param ribs Places of the ribs along it.
 */
export function crowned(
  axis: "x" | "z",
  ribs: readonly number[] = [],
): IDetailForm.Dress {
  const gutters = [
    [-0.5, [-0.5, 0.4]],
    [[0.5, -0.4], 0.5],
  ] as const;
  return bodies(
    cutOut(axis, [-0.5, 0.5], arch(0.2, -0.5, 0.47)),
    ...ribs.map((at): ICellDress.IBody => cutOut(axis, [[at, -0.15], [at, 0.15]], arch(0.3, -0.4, 0.5))),
    ...gutters.map((edge) => axis === "z"
      ? block([edge, [-0.35, 0], [-0.49, 0.49]], "z")
      : block([[-0.49, 0.49], [-0.35, 0], edge], "x")),
  );
}

/** The roof's section, from its foot over the shoulders to the crown: upright sides under half an ellipse. */
function arch(
  inset: number,
  foot: number,
  top: number,
): Parameters<typeof cutOut>[2] {
  const point = (side: 1 | -1, across: number, up: number) =>
    [
      [0.5 * side * across, -inset * side * across],
      0.05 + (top - 0.05) * up,
    ] as const;
  return [
    [[-0.5, inset], foot],
    [[0.5, -inset], foot],
    ...QUARTER.map(([across, up]) => point(1, across, up)),
    ...QUARTER.slice(0, -1).reverse().map(([across, up]) => point(-1, across, up)),
  ];
}
