import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { minus } from "./minus";
import { plus } from "./plus";
import { product } from "./product";

/**
 * The given sizes with those that follow them, each by the law of its family until it is stated.
 *
 * @param given What the author states and the reference gives.
 * @param laws The relation of each size that follows others, by their names.
 */
export function lawful<Name extends string>(
  given: Readonly<Partial<Record<Name, PartMeasure>>>,
  laws: Readonly<Partial<Record<Name, IAutoMovieModelDeclaration.IExpression<Name>>>>,
): Readonly<Partial<Record<Name, PartMeasure>>> {
  const size: Partial<Record<Name, PartMeasure>> = { ...given };
  const sizeOf = (name: Name): PartMeasure => {
    const law: IAutoMovieModelDeclaration.IExpression<Name> | undefined = laws[name];
    return (size[name] ??= law === undefined ? { dimension: name } : read(law));
  };
  const read = (law: IAutoMovieModelDeclaration.IExpression<Name>): PartMeasure => {
    if (typeof law === "number") return law;
    if ("dimension" in law) return sizeOf(law.dimension);
    if ("function" in law) return { function: law.function, of: read(law.of) };
    const left: PartMeasure = read(law.left);
    const right: PartMeasure = read(law.right);
    switch (law.operator) {
      case "+":
        return plus(left, right);
      case "-":
        return minus(left, right);
      case "*":
        return product(left, right);
      case "/":
      case "^":
      case "min":
      case "max":
        return { operator: law.operator, left, right };
    }
  };
  for (const name of Object.keys(laws) as Name[]) sizeOf(name);
  return size;
}
