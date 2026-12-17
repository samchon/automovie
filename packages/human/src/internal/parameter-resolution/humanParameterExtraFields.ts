import type { IAutoMovieHumanError } from "@automovie/interface";

import { humanParameterError } from "./humanParameterError";

/** Report only extra own fields in deterministic UTF-16 order after declared fields. */
export function humanParameterExtraFields(
  source: Readonly<Record<string, unknown>>,
  fields: object,
  path: string,
  errors: IAutoMovieHumanError[],
  neutral: boolean = false,
): void {
  let extra: string[] | undefined;
  for (const name in source)
    if (Object.hasOwn(source, name) && !Object.hasOwn(fields, name))
      (extra ??= []).push(name);
  if (extra === undefined) return;
  extra.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
  for (const key of extra) {
    const pose: boolean = neutral && key === "pose";
    if (pose && source[key] === undefined) continue;
    errors.push(
      humanParameterError(
        "syntax",
        `${path}.${key}`,
        "only declared fields",
        pose ? "Pose belongs to the observation." : "Undeclared field.",
      ),
    );
  }
}
