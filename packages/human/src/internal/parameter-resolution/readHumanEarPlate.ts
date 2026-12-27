import type {
  IAutoMovieHumanEarPlate,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterDomain } from "./humanParameterDomain";
import { humanParameterError } from "./humanParameterError";

/** Admit one complete drawing and report every malformed or out-of-range field. */
export function readHumanEarPlate(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
): IAutoMovieHumanEarPlate | undefined {
  const before: number = errors.length;
  const plate: IAutoMovieHumanEarPlate | undefined = copyHumanParameterForm(
    input,
    {
      fields: {
        length: "number",
        rootWidth: "number",
        taper: "number",
        tipCurvature: "number",
        sweep: "number",
        droop: "number",
      },
    },
    path,
    errors,
  ) as IAutoMovieHumanEarPlate | undefined;
  if (!plate) return undefined;
  const check = (
    key: keyof IAutoMovieHumanEarPlate,
    valid: boolean,
    expected: string,
  ): void => {
    const value: number = plate[key];
    if (value !== undefined && !valid)
      errors.push(humanParameterError("measurement", path + "." + key, expected,
        "The plate must keep positive breadth and reach behind the concha.", value));
  };
  const { admits } = humanParameterDomain({
    type: "measure",
    sign: "positive",
  });
  check("length", admits(plate.length), "a positive length in millimetres");
  check(
    "rootWidth",
    admits(plate.rootWidth),
    "a positive width in millimetres",
  );
  check("taper", plate.taper > 0 && plate.taper <= 1, "a scale in (0, 1]");
  check(
    "tipCurvature",
    plate.tipCurvature >= 0 && plate.tipCurvature <= 1,
    "a share in [0, 1]",
  );
  check(
    "sweep",
    plate.sweep > -90 && plate.sweep < 90,
    "an angle in (-90, 90) degrees",
  );
  check(
    "droop",
    plate.droop > -90 && plate.droop < 90,
    "an angle in (-90, 90) degrees",
  );
  return errors.length === before ? plate : undefined;
}
