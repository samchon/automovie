import type {
  IAutoMovieHumanDesign,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { HUMAN_DESIGN_SITES } from "./HUMAN_DESIGN_SITES";
import type { HumanParameterForm } from "./HumanParameterForm";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

/** Copy design rows in schema order. Reject an ambiguous unit before doing arithmetic. */
export function readHumanDesignTargets(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
): unknown {
  const pins: boolean = path.endsWith(".pins");
  if (!Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "a list of sites",
        "Invalid design rows.",
      ),
    );
    return undefined;
  }
  const rows: IRow[] = [];
  input.forEach((value: unknown, index: number): void => {
    const before: number = errors.length;
    const at: string = path + "." + index;
    const read: unknown = copyHumanParameterForm(value, pins ? PINS : TARGETS, at, errors);
    if (before !== errors.length) return;
    const row = read as IRow;
    if (row.side !== undefined && !HUMAN_DESIGN_SITES[row.name])
      errors.push(humanParameterError("constraint", at + ".side", "an unpaired site",
        "This dimension belongs to the whole person."));
    if (pins) {
      if (errors.length === before) rows.push(row);
      return;
    }
    const absolute: boolean = row.mm !== undefined;
    if (
      absolute === (row.ratio !== undefined) || absolute === (row.reference !== undefined)
    )
      errors.push(humanParameterError("syntax", at, "mm or a ratio and reference",
        "A target needs exactly one length rule."));
    for (const key of ["mm", "ratio"] as const) {
      const value = row[key];
      if (value !== undefined && !(value > 0 && value < Infinity))
        errors.push(humanParameterError("measurement", at + "." + key, "a positive finite value",
          "This target cannot define a length.", value));
    }
    if (errors.length === before) rows.push(row);
  });
  return rows.length ? Object.freeze(rows) : undefined;
}

interface IRow extends IAutoMovieHumanDesign.ISite {
  readonly mm?: number;
  readonly ratio?: number;
  readonly reference?: string;
}

const SITE = {
  name: Object.keys(HUMAN_DESIGN_SITES),
  side: { optional: ["left", "right"] },
} as const;
const PINS: HumanParameterForm = { fields: SITE };
const TARGETS: HumanParameterForm = {
  fields: {
    ...SITE,
    mm: { optional: "number" },
    reference: { optional: ["stature", "neutral", ...SITE.name] },
    ratio: { optional: "number" },
  },
};
