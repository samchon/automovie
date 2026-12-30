import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The four corners of a tassel, from right to left along either hem. */
export function matTassel<D extends string>(
  tassels: AutoMovieArchetypeRitualProps.IMatBuild["tassels"],
  width: IAutoMovieModelDeclaration.IBind<number, D>,
  length: IAutoMovieModelDeclaration.IBind<number, D>,
) {
  type Scope = D | "{tassel}";
  const middle = difference<Scope>(0.5, quotient<Scope>(
    sum<Scope>({ dimension: "{tassel}" }, 0.5), tassels.count,
  ));
  const reach = quotient<never>(scaled<never>(0.5, tassels.width), tassels.count);
  const right = scaled<Scope>(sum<Scope>(middle, reach), width);
  const left = scaled<Scope>(difference<Scope>(middle, reach), width);
  const root = scaled<D>(scaled<never>(tassels.root, tassels.length), length);
  const tip = scaled<D>(tassels.length, length);
  return [
    { x: right, y: root },
    { x: right, y: tip },
    { x: left, y: tip },
    { x: left, y: root },
  ] as const;
}
