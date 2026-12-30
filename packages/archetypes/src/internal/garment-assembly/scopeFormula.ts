import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

/** Section and arc names belong to the dressing. */
export function scopeFormula(
  value: D.Formula,
  name: (id: string) => string,
): D.Formula {
  if (typeof value === "number") return value;
  if (typeof value === "string") return name(value);
  const visit = (child: D.Formula): D.Formula => scopeFormula(child, name);
  switch (value.type) {
    case "section":
    case "section-height":
      return value;
    case "quotient":
      return { ...value, numerator: visit(value.numerator), denominator: visit(value.denominator) };
    case "tan":
      return { ...value, degrees: visit(value.degrees) };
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
