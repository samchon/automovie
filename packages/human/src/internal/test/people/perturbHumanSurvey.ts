import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";

/** Ask for alternate calipers and tapes beside the prediction on both sides of a skin join. */
export function perturbHumanSurvey(
  person: IAutoMovieHumanParameters,
): Omit<Required<IAutoMovieHumanBodyMeasures>, "acrossBackShoulderWidth"> {
  const known: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
  // Perry et al. 2021 (Front. Robot. AI 8:576783, Table 3) give the half axes of six forearms.
  // The high hip is halfway from the waist to the seat. The shoulder width has a test of its own.
  const usual: Omit<Required<IAutoMovieHumanBodyMeasures>, "acrossBackShoulderWidth"> = {
    ...known,
    highHipCircumference: (known.waistCircumference + known.hipCircumference) / 2,
    forearmBreadth: 2 * 0.1749 * known.forearmCircumference,
    forearmDepth: 2 * 0.1365 * known.forearmCircumference,
  };
  const stated: typeof usual = { ...usual };
  (Object.keys(usual) as (keyof typeof usual)[]).forEach((name, i) => {
    if (name !== "sex" && /Circumference|Breadth|Depth/u.test(name)) stated[name] = usual[name] * (i % 2 ? 1.03 : 0.97);
  });
  return stated;
}
