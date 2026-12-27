import type {
  AutoMovieHumanHairColor,
  IAutoMovieHumanError,
} from "@automovie/interface";

import type { IHumanParameterVariant } from "./IHumanParameterVariant";
import { copyHumanParameterForm } from "./copyHumanParameterForm";

/** Hair, brows and lashes share the words for a colour and the record of its pigment. */
export const HUMAN_PARAMETER_HAIR_COLOR: IHumanParameterVariant<
  AutoMovieHumanHairColor,
  false
> = {
  type: "variant",
  values: {
    black: true,
    darkBrown: true,
    brown: true,
    lightBrown: true,
    blond: true,
    auburn: true,
    red: true,
    gray: true,
    white: true,
  },
  read: (
    input: object,
    path: string,
    errors: IAutoMovieHumanError[],
  ): unknown =>
    copyHumanParameterForm(
      input,
      {
        fields: {
          eumelanin: "number",
          pheomelanin: "number",
          white: "number",
          dye: {
            optional: {
              fields: {
                color: "string",
                strength: "number",
                from: "number",
                to: "number",
              },
            },
          },
        },
      },
      path,
      errors,
    ),
};
