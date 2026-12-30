import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

/**
 * Express radial loss in the same arithmetic that certifies all formula tables.
 * Work in units of the initial radius. If b is the relative bore and u is
 * the paid share, the outside radius is r = sqrt(b² + (1-u)(1-b²)).
 * Use (1-r)/(1-b) = u(1+b)/(1+r) to keep a thin layer or a small loss.
 */
export function windingTerm(
  { fullRadius, coreRadius, retained, unit }: IAutoMovieModelCouplingFormula.IWinding,
  least: number,
  greatest: number,
): IAutoMovieModelCouplingFormula.ITerm {
  if (!(Number.isFinite(fullRadius) && Number.isFinite(coreRadius) && fullRadius > coreRadius && coreRadius > 0))
    throw new RangeError("The full radius must exceed the positive core radius.");
  if (!(Number.isFinite(retained) && retained >= 0 && retained < 1))
    throw new RangeError("The retained fraction of wound depth must be in [0, 1).");
  if (!(least >= 0 && least < greatest && greatest <= 1))
    throw new RangeError("The paid share of wound area must stay in [0, 1].");
  if (unit !== "m" && unit !== "share")
    throw new RangeError("Radial loss is measured in metres or as a share of full radius.");

  const depth = fullRadius - coreRadius;
  const bore = coreRadius / fullRadius;
  const inner = bore * bore;
  if (inner === 0)
    throw new RangeError("The relative core area is too small to represent.");
  const outside: IAutoMovieModelCouplingFormula.ITerm = {
    type: "sqrt",
    of: {
      type: "+",
      left: inner,
      right: {
        type: "*",
        left: { type: "-", left: 1, right: "leader" },
        right: (depth / fullRadius) * (1 + bore),
      },
    },
  };
  return {
    type: "*",
    left: unit === "m" ? depth : depth / fullRadius,
    right: {
      type: "min",
      left: 1 - retained,
      right: {
        type: "/",
        left: { type: "*", left: "leader", right: 1 + bore },
        right: { type: "+", left: 1, right: outside },
      },
    },
  };
}
