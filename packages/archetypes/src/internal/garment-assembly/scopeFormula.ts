import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Section and landmark names belong to the dressing; figure names belong to the assembly. */
export function scopeFormula(
  value: IAutoMovieGarmentDeclaration.Formula,
  name: (id: string) => string,
): IAutoMovieGarmentDeclaration.Formula {
  if (typeof value === "number") return value;
  if (typeof value === "string") return name(value);
  const visit = (
    child: IAutoMovieGarmentDeclaration.Formula,
  ): IAutoMovieGarmentDeclaration.Formula => scopeFormula(child, name);
  switch (value.type) {
    case "section":
    case "section-height":
    case "wearerJoint":
    case "wearerDistance":
    case "wearerAngle":
      return value;
    case "difference":
    case "power":
      return { ...value, left: visit(value.left), right: visit(value.right) };
    case "asin":
    case "acos":
    case "atan":
    case "sqrt":
    case "cbrt":
    case "ln":
    case "exp":
    case "floor":
      return { ...value, of: visit(value.of) };
    case "sin":
    case "cos":
      return { ...value, degrees: visit(value.degrees) };
    case "tan":
      return { ...value, degrees: visit(value.degrees) };
    case "quotient":
      return {
        ...value,
        numerator: visit(value.numerator),
        denominator: visit(value.denominator),
      };
    case "leastBy":
      return {
        ...value,
        values: value.values.map((item) => ({
          by: visit(item.by),
          value: visit(item.value),
        })),
      };
    case "least":
    case "most":
    case "product":
    case "sum":
      return { ...value, values: value.values.map(visit) };
  }
}
