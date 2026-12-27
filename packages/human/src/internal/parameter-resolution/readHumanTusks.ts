import type {
  IAutoMovieHumanError,
  IAutoMovieHumanTusk,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_UPPER } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterDomain } from "./humanParameterDomain";
import { humanParameterError } from "./humanParameterError";

/** The permanent row contains all slots, including those absent from a primary row. */
const TUSK = {
  fields: {
    root: ["upper", "lower"].flatMap((jaw) =>
      ["left", "right"].flatMap((side) =>
        HUMAN_MOUTH_PRIOR_UPPER.map(({ name }) => `${jaw}.${side}.${name}`),
      ),
    ),
    exposedLength: "number",
    splay: "number",
    curvature: "number",
    taper: "number",
    opening: { optional: ["part", "seal"] },
  },
} as const;

/** Read independent replacements in author order. The first valid use owns the root. */
export function readHumanTusks(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
): readonly IAutoMovieHumanTusk[] | undefined {
  if (!Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "a list of tusks",
        "Invalid dental selections.",
      ),
    );
    return undefined;
  }
  const roots = new Map<string, string>();
  const tusks: IAutoMovieHumanTusk[] = [];
  const { admits } = humanParameterDomain({
    type: "measure",
    sign: "positive",
  });
  for (const [index, value] of input.entries()) {
    const before: number = errors.length;
    const at: string = path + "." + index;
    const tusk = copyHumanParameterForm(
      value,
      TUSK,
      at,
      errors,
    ) as IAutoMovieHumanTusk | undefined;
    if (!tusk) continue;
    const held: string | undefined = roots.get(tusk.root);
    if (held !== undefined)
      errors.push(humanParameterError("constraint", at + ".root", "an unused root",
        `The crown at ${tusk.root} already belongs to ${held}.`));
    const check = (
      key: "exposedLength" | "splay" | "curvature" | "taper", valid: boolean, expected: string,
    ): void => {
      if (tusk[key] !== undefined && !valid)
        errors.push(humanParameterError("measurement", at + "." + key, expected,
          "The crown needs a positive, open arc and a narrowing cross section.", tusk[key]));
    };
    check(
      "exposedLength",
      admits(tusk.exposedLength),
      "a positive arc length in millimetres",
    );
    check(
      "splay",
      tusk.splay > -90 && tusk.splay < 90,
      "an inclination in (-90, 90) degrees",
    );
    check(
      "curvature",
      tusk.curvature > -180 && tusk.curvature < 180,
      "a turn in (-180, 180) degrees",
    );
    check("taper", tusk.taper >= 0 && tusk.taper <= 1, "a taper in [0, 1]");
    if (before !== errors.length) continue;
    roots.set(tusk.root, at);
    tusks.push(tusk);
  }
  return tusks.length ? Object.freeze(tusks) : undefined;
}
