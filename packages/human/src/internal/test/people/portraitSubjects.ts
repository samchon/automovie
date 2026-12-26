import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import type { IHumanCapturePerson } from "../../../executable/capture/IHumanCapturePerson";
import { bareHumanParameters } from "../../../executable/capture/bareHumanParameters";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { M_FINISHED_PARAMETERS } from "../../../executable/capture/people/M_FINISHED_PARAMETERS";
import { F_FINISHED_PARAMETERS } from "../../../executable/capture/skin-appearance/F_FINISHED_PARAMETERS";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";

/**
 * Offer the adult comparison subjects to the capture host: `<name>` clothed, and
 * `<name>@head` in pictures that end at the neck and need no clothes. `<name>.shape@head` is the same
 * head in clay, without its skin finish, hair, brows and lashes, under the same cameras and lights, and
 * `<name>.shape@mannequin` the whole figure in clay. `f1` is here by her head alone.
 *
 * The original adults keep their own measurements. Their survey records
 * state no ages, so the list below states that they are adults. The child belongs
 * to the numerical checks alone.
 *
 * @internal
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
  function offer(name: string, person: Omit<IHumanCapturePerson, "shape">): void {
    if (Object.hasOwn(offered, name)) throw new Error(`Duplicate portrait name ${name}.`);
    offered[name] = createHumanCommissionedSubject(name, "portrait", { ...person, shape: name });
    offered[`${name}@head`] = createHumanCommissionedSubject(name, "head", { ...person, shape: name });
    for (const pose of ["head", "mannequin"] as const)
      offered[`${name}.shape@${pose}`] = createHumanCommissionedSubject(
        `${name}.shape`, pose, { ...person, shape: name, parameters: bareHumanParameters(person.parameters) },
      );
  }
  const f1: IHumanCapturePerson = HUMAN_CAPTURE_PEOPLE["f1-finished"]!;
  offered["f1@head"] = createHumanCommissionedSubject("f1", "head", f1);
  offered["f1.shape@head"] = createHumanCommissionedSubject(
    "f1.shape", "head", { ...f1, parameters: bareHumanParameters(f1.parameters) },
  );
  const adults: readonly (keyof typeof HUMAN_TEST_PEOPLE)[] = [
    "averageWoman", "averageMan", "smallWoman", "largeWoman", "smallMan", "largeMan", "heavyMan", "unequalWoman",
  ];
  for (const name of adults) {
    const parameters: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name].params;
    const finish: IAutoMovieHumanParameters = parameters.body.anatomy.sex === "female"
      ? F_FINISHED_PARAMETERS : M_FINISHED_PARAMETERS;
    offer(name, {
      adult: true,
      parameters: { ...parameters, appearance: finish.appearance!, pigmentation: finish.pigmentation! },
    });
  }
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    const age: number | undefined = parameters.body.ageYears;
    if (age !== undefined && age >= HUMAN_CAPTURE_ADULT_AGE) offer(name, { parameters });
  }
  return offered;
}
