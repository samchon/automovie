import type { IHumanParameterMeasure } from "./IHumanParameterMeasure";
import type { IHumanParameterRange } from "./IHumanParameterRange";

/** What a number may be under its rule. */
interface IDomain {
  /** The domain in words, after "Supply". */
  readonly expected: string;
  readonly admits: (value: number) => boolean;
  /** The admitted number next to a refused one, or `undefined` where none lies next to it. */
  readonly nearest: (value: number) => number | undefined;
}

/** Read the domain of a number from its rule, for every place that judges one. */
export function humanParameterDomain(
  rule: IHumanParameterRange | IHumanParameterMeasure,
): IDomain {
  if (rule.type === "range") {
    const { min, max, integer } = rule;
    return {
      expected: `${integer ? "an integer" : "a number"} in [${min}, ${max}]`,
      admits: (value: number): boolean =>
        value >= min && value <= max && (!integer || Number.isInteger(value)),
      nearest: (value: number): number | undefined => {
        // Neither infinity nor NaN is a measure, so nothing lies near it.
        if (!Number.isFinite(value)) return undefined;
        const near: number = Math.min(max, Math.max(min, value));
        return integer ? Math.round(near) : near;
      },
    };
  }
  switch (rule.sign) {
    case "positive":
      return {
        expected: "a finite number above 0",
        admits: (value: number): boolean => value > 0 && value < Infinity,
        // The numbers above 0 have no least one.
        nearest: (): undefined => undefined,
      };
    case "unsigned":
      return {
        expected: "a finite number of at least 0",
        admits: (value: number): boolean => value >= 0 && value < Infinity,
        nearest: (value: number): number | undefined => value < 0 && value > -Infinity ? 0 : undefined,
      };
    case "signed":
      return {
        expected: "a finite number",
        admits: (value: number): boolean => Number.isFinite(value),
        nearest: (): undefined => undefined,
      };
  }
}
