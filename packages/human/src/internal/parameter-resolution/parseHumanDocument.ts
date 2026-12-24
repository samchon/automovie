import type {
  IAutoMovieHumanError,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanParameterError } from "./humanParameterError";

/** Parse a JSON document without attaching it to the failure. */
export function parseHumanDocument(
  text: string,
): IAutoMovieResult<unknown, IAutoMovieHumanError, null> {
  try {
    return { success: true, value: JSON.parse(text) as unknown };
  } catch {
    return {
      success: false,
      value: null,
      errors: [
        humanParameterError(
          "syntax",
          "$",
          "neutral JSON",
          "Invalid JSON document.",
        ),
      ],
    };
  }
}
