import type { IAutoMovieModelChoice, IAutoMovieModelOption } from "@automovie/interface";

import { setOwnProperty } from "../part-model/setOwnProperty";

/** Apply explicit options at every depth and share every untouched branch. */
export function applyChoiceOverrides(
  choices: Readonly<Record<string, IAutoMovieModelChoice<string, string>>>,
  overrides: Readonly<Record<string, string>>,
): Readonly<Record<string, IAutoMovieModelChoice<string, string>>> {
  let changed: boolean = false;
  const out: Record<string, IAutoMovieModelChoice<string, string>> = {};
  for (const [axis, choice] of Object.entries(choices)) {
    const hasOverride: boolean = Object.hasOwn(overrides, axis);
    let optionsChanged: boolean = false;
    const nextOptions: Record<string, IAutoMovieModelOption<string>> = {};
    for (const [optName, opt] of Object.entries(choice.options)) {
      if (opt.choices !== undefined) {
        const sub = applyChoiceOverrides(opt.choices, overrides);
        if (sub !== opt.choices) {
          optionsChanged = true;
          setOwnProperty(nextOptions, optName, { ...opt, choices: sub });
          continue;
        }
      }
      setOwnProperty(nextOptions, optName, opt);
    }
    if (hasOverride || optionsChanged) {
      changed = true;
      setOwnProperty(out, axis, {
        ...choice,
        ...(hasOverride ? { value: overrides[axis] } : {}),
        ...(optionsChanged ? { options: nextOptions } : {}),
      });
    } else {
      setOwnProperty(out, axis, choice);
    }
  }
  return changed ? out : choices;
}
