import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartDefaults,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_DEFAULT_ENTRIES } from "../../defaults/HUMAN_DEFAULT_ENTRIES";
import { valued } from "../../defaults/valued";
import type { IHumanMotionFinding } from "../../human-refusal-diagnostics/IHumanMotionFinding";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";

/**
 * Replace defaults for a whole occurrence. The part carries each new value as
 * an overridden use, which every later read of that default finds beneath it,
 * so place it before any length or operation is prepared.
 *
 * @param context The occurrence.
 * @param props The overrides.
 * @param path The operand's address, for the findings.
 * @returns A part without motion, or every finding of the overrides.
 */
export function prepareDefaults(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPartDefaults["props"],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const findings: IHumanMotionFinding[] = [];
  const seen: Set<IAutoMovieMotionHumanDefault.Key> = new Set();
  for (const [i, item] of props.overrides.entries()) {
    const axis: string = `${path}.props.overrides[${i}]`;
    if (!Object.hasOwn(HUMAN_DEFAULT_ENTRIES, item.key))
      findings.push({
        kind: "parameter",
        axis: `${axis}.key`,
        value: item.key,
        feasible: {
          kind: "alternatives",
          values: Object.keys(HUMAN_DEFAULT_ENTRIES),
        },
        reason: "no default has this key",
        fix: "name a default of the table",
      });
    else if ((item.key === "reach.recourse") !== (typeof item.value !== "number"))
      findings.push({
        kind: "parameter",
        axis: `${axis}.value`,
        value: item.value,
        reason: `the override of ${item.key} changes the default's value kind`,
        fix: item.key === "reach.recourse"
          ? "give the ordered list of recourses"
          : "give a number in the default's unit",
      });
    else if (typeof item.value === "number" && !Number.isFinite(item.value))
      findings.push({
        kind: "parameter",
        axis: `${axis}.value`,
        value: item.value,
        reason: `the override of ${item.key} is not a finite number`,
        fix: "give a number in the default's unit",
      });
    else if (
      item.key === "clearance.armSwing" &&
      typeof item.value === "number" &&
      item.value < 0
    )
      findings.push({
        kind: "parameter",
        axis: `${axis}.value`,
        value: item.value,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "degrees" },
        reason: "the arm swing clearance cap must be a nonnegative angle",
        fix: "give the maximum added shoulder abduction in degrees, at least zero",
      });
    if (item.citation.trim() === "")
      findings.push({
        kind: "parameter",
        axis: `${axis}.citation`,
        value: item.citation,
        reason: `the override of ${item.key} cites nothing`,
        fix: "cite the study or measurement the overriding value comes from",
      });
    if (seen.has(item.key))
      findings.push({
        kind: "parameter",
        axis: `${axis}.key`,
        value: item.key,
        reason: `${item.key} is overridden twice`,
        fix: "override each default once",
      });
    seen.add(item.key);
  }
  if (findings.length > 0) return humanValidationFailure(context, findings);
  return {
    success: true,
    value: prepareHumanPart({
      defaults: props.overrides.map(
        (
          item: IAutoMovieMotionHumanDefault.IOverride,
        ): IAutoMovieMotionHumanDefault.IUse =>
          valued(HUMAN_DEFAULT_ENTRIES[item.key], item.value, true, {
            type: "cited",
            citation: item.citation,
          }).use,
      ),
    }),
  };
}
