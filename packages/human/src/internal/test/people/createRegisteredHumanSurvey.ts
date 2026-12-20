import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { humanBindPaths } from "../../model/humanBindPaths";
import { humanObservedSkeleton } from "../../model/humanObservedSkeleton";
import { M_AVERAGE } from "./M_AVERAGE";

// Treat a generated survey mean as a synthetic scan. Supply a separate T
// origin so using the display skeleton to seat the bind charts fails.
// Publication tests compute the identity after applying their own edits.
export function createRegisteredHumanSurvey(): IAutoMovieModelProducts.ISkinPreparation {
  const parameters: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
  parameters.body.anatomy = AutoMovieHumanBodyAnatomy.resolve(parameters);
  const source: ReturnType<typeof AutoMovieHumanBodyLaw.prepare> = AutoMovieHumanBodyLaw.prepare(parameters);
  assert.ok(source.success);
  const native: IAutoMovieHumanInput.IObservation[] = source.value.anatomy.bones.map(
    ({ bone, position, toward }): IAutoMovieHumanInput.IObservation => ({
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
    construction: { detail: "coordinates", chord: 0.0006, piecesChord: 0.0001 },
  };
}
