import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";
import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";
import { MASS_AXES } from "./MASS_AXES";
import type { MassAxis } from "./MassAxis";
import { contributionsMass } from "./contributionsMass";
import { finishArchetypeMassRecord } from "./finishArchetypeMassRecord";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { weightedProductArchetypeMassArithmetic } from "./weightedProductArchetypeMassArithmetic";

/**
 * Reduce ordered principal moments and parallel-axis terms about the admitted centre.
 * A prepared inventory supplies fresh destinations in solid order for each mass edit.
 */
export function finishPlacedArchetypeMass(
  mass: number,
  solids: readonly IPlacedArchetypeSolid[],
  normalized: IArchetypeMassArithmeticNormalizationResult,
  centre: IAutoMovieVector3,
  destinations?: [string, number][],
  bases?: readonly NonNullable<IPlacedArchetypeSolid["axes"]>[],
): AutoMovieArchetypeMass.IProperties {
  // Sum R diag(i) R^T m + m (|d|² E - d d^T) about the common centre.
  const tensor: Record<keyof AutoMovieArchetypeMass.IInertia, number[]> =
    contributionsMass();
  for (let index: number = 0; index < solids.length; ++index) {
    const solid: IPlacedArchetypeSolid = solids[index]!;
    if (solid.share === 0) continue;
    const product: (a: number, b?: number, c?: number) => number =
      weightedProductArchetypeMassArithmetic(
        mass,
        solid.share,
        normalized.scale,
        normalized.total,
      );
    const destination: [string, number] | undefined = destinations?.[index] ??
      solid.entry;
    if (destination !== undefined) destination[1] = product(1);
    const basis: IPlacedArchetypeSolid["axes"] = bases?.[index] ?? solid.axes;
    if (basis === undefined)
      throw new Error(`Missing principal axes at solid ${index}`);
    const axes: NonNullable<IPlacedArchetypeSolid["axes"]> = basis;
    const d: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      solid.centre,
      centre,
    );
    const principal: readonly number[] = [
      solid.unit.x,
      solid.unit.y,
      solid.unit.z,
    ];
    function entry(a: MassAxis, b: MassAxis): number {
      const terms: number[] = principal.map(
        (value: number, k: number): number =>
          product(value, axes[k]![a], axes[k]![b]),
      );
      if (a === b) {
        for (const axis of MASS_AXES)
          if (axis !== a) terms.push(product(d[axis], d[axis]));
      } else terms.push(product(-d[a], d[b]));
      return sumArchetypeMassArithmetic(terms);
    }
    tensor.xx.push(entry("x", "x"));
    tensor.yy.push(entry("y", "y"));
    tensor.zz.push(entry("z", "z"));
    tensor.xy.push(entry("x", "y"));
    tensor.xz.push(entry("x", "z"));
    tensor.yz.push(entry("y", "z"));
  }
  return finishArchetypeMassRecord(mass, centre, tensor);
}
