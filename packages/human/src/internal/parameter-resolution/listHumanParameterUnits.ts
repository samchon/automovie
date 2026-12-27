import { listHumanParameterRules } from "./listHumanParameterRules";

/** List the lengths, angles and indices below a group with their units. */
export function listHumanParameterUnits(
  group: string,
): Readonly<Record<string, "millimetre" | "degree" | "percent" | "ratio">> {
  return Object.fromEntries(
    listHumanParameterRules(group).flatMap(
      (
        [field, rule],
      ): (readonly [string, "millimetre" | "degree" | "percent" | "ratio"])[] => {
        if (rule.type === "measure")
          return [[field, rule.unit ?? "millimetre"]];
        return rule.type === "range" && rule.unit ? [[field, rule.unit]] : [];
      },
    ),
  );
}
