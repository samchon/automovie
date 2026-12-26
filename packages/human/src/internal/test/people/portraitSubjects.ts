import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { M_FINISHED_PARAMETERS } from "../../../executable/capture/people/M_FINISHED_PARAMETERS";
import { F_FINISHED_PARAMETERS } from "../../../executable/capture/skin-appearance/F_FINISHED_PARAMETERS";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";

/**
 * Offer the adult comparison subjects to the capture host.
 *
 * The original adults keep their own measurements. Their survey records
 * state no ages. The child belongs to the numerical checks alone.
 *
 * @internal
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
  const adults: readonly (keyof typeof HUMAN_TEST_PEOPLE)[] = [
    "averageWoman", "averageMan", "smallWoman", "largeWoman", "smallMan", "largeMan", "heavyMan", "unequalWoman",
  ];
  for (const name of adults) {
    const parameters: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name].params;
    const finish: IAutoMovieHumanParameters = parameters.body.anatomy.sex === "female"
      ? F_FINISHED_PARAMETERS : M_FINISHED_PARAMETERS;
    offered[name] = createHumanCommissionedSubject(name, "portrait", {
      shape: name,
      parameters: { ...parameters, appearance: finish.appearance!, pigmentation: finish.pigmentation! },
    });
  }
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    const age: number | undefined = parameters.body.ageYears;
    if (age !== undefined && age >= 18) {
      if (Object.hasOwn(offered, name)) throw new Error(`Duplicate portrait name ${name}.`);
      offered[name] = createHumanCommissionedSubject(name, "portrait", { shape: name, parameters });
    }
  }
  return offered;
}
