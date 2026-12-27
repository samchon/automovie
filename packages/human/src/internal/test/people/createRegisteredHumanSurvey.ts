import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters, IAutoMovieModelProducts } from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanCanonicalBindOf } from "../../canonical-body/canonical-bind/humanCanonicalBindOf";
import { humanCalibrationRig } from "../../model/humanCalibrationRig";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanTestPerson } from "./IHumanTestPerson";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";

/**
 * Take a generated person as a survey that a skin is prepared from.
 *
 * The skeleton and the bind come from the function that calibrates every generated person, so its
 * arms hang in the bind and stand out straight in the T posture. The lines of the bind come in
 * reverse, since their order means nothing. Tests of a publication compute the identity after their
 * own edits.
 */
export function createRegisteredHumanSurvey(
  person: Pick<IHumanTestPerson, "params"> = HUMAN_TEST_PEOPLE.averageMan,
): IAutoMovieModelProducts.ISkinPreparation {
  const parameters: IAutoMovieHumanParameters = structuredClone(person.params);
  parameters.body.anatomy = AutoMovieHumanBodyAnatomy.resolve(parameters);
  const rig: ReturnType<typeof humanCalibrationRig> =
    humanCalibrationRig(humanCanonicalBindOf(parameters).bones, "survey mean");
  if (!rig.success) assert.fail(rig.errors.map(({ reason }) => reason).join("\n"));
  const { skeleton, bind } = rig.value;
  return {
    identity: "synthetic", parameters, skeleton, bind: [...bind].reverse(),
    construction: { detail: "coordinates", accuracy: HUMAN_SKIN_ACCURACY },
  };
}
