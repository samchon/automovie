import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import type { IAutoMovieHumanCalibrationBone } from "../../../typings/IAutoMovieHumanCalibrationBone";
import { humanCanonicalBindOf } from "../../canonical-body/canonical-bind/humanCanonicalBindOf";
import { HUMAN_REFERENCE_SAMPLING } from "../../model/HUMAN_REFERENCE_SAMPLING";
import { humanBindPaths } from "../../model/humanBindPaths";
import { humanObservedSkeleton } from "../../model/humanObservedSkeleton";
import type { IHumanTestPerson } from "./IHumanTestPerson";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";

// Treat a generated survey mean as a synthetic scan. Supply a separate T
// origin so using the display skeleton to seat the bind charts fails.
// Publication tests compute the identity after applying their own edits.
export function createRegisteredHumanSurvey(
  person: Pick<IHumanTestPerson, "params"> = HUMAN_TEST_PEOPLE.averageMan,
): IAutoMovieModelProducts.ISkinPreparation {
  const parameters: IAutoMovieHumanParameters = structuredClone(person.params);
  parameters.body.anatomy = AutoMovieHumanBodyAnatomy.resolve(parameters);
  const native: IAutoMovieHumanInput.IObservation[] = humanCanonicalBindOf(parameters).bones.map(
    ({ bone, position, toward }: IAutoMovieHumanCalibrationBone): IAutoMovieHumanInput.IObservation => ({
      joint: bone as AutoMovieHumanJointName,
      source: "survey mean", posture: "bind", frame: "forward-up-left-mm",
      center: { x: position[0], y: position[1], z: position[2] },
      toward: { x: toward[0], y: toward[1], z: toward[2] },
      transverse: { x: 0, y: 0.6, z: 0.8 },
    }),
  );
  const rig: ReturnType<typeof humanObservedSkeleton> = humanObservedSkeleton(native.map(
    (item): IAutoMovieHumanInput.IObservation => ({
      ...item, posture: "T",
      center: { ...item.center, x: item.center.x + 100 },
      toward: { ...item.toward!, x: item.toward!.x + 100 },
    }),
  ));
  const bind: ReturnType<typeof humanBindPaths> = humanBindPaths(native);
  assert.ok(rig.success && bind.success);
  return {
    identity: "synthetic", parameters, skeleton: rig.value, bind: [...bind.value].reverse(),
    construction: { detail: "coordinates", ...HUMAN_REFERENCE_SAMPLING },
  };
}
