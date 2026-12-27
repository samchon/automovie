import type {
  AutoMovieHumanIrisColor,
  IAutoMovieHumanError,
} from "@automovie/interface";

import type { IHumanParameterVariant } from "./IHumanParameterVariant";
import { copyHumanParameterForm } from "./copyHumanParameterForm";

/** A word for the colour of an iris, or its own colours. */
export const HUMAN_PARAMETER_IRIS: IHumanParameterVariant<AutoMovieHumanIrisColor, false> = {
  type: "variant",
  values: {
    blue: true,
    gray: true,
    green: true,
    hazel: true,
    lightBrown: true,
    brown: true,
    darkBrown: true,
  },
  read: (
    input: object,
    path: string,
    errors: IAutoMovieHumanError[],
  ): unknown =>
    copyHumanParameterForm(
      input,
      { fields: { outer: "string", inner: "string" } },
      path,
      errors,
    ),
};
