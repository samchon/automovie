import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { readRig } from "./readRig";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** The mass of each link of some bodies and where its centre is in the world. */
export function listWeights(
  staging: IAutoMovieStaging,
  bodies: readonly string[],
  frame: (body: string, link: string) => IAutoMovieRigidTransform,
): readonly { readonly mass: number; readonly centre: IAutoMovieVector3 }[] {
  return bodies.flatMap((id) => readRig(staging, id).links.map((link) => {
    assert.ok(link.mass, `nobody knows the mass of ${link.id}`);
    const { mass, centre } = link.mass;
    return { mass, centre: AutoMovieGeometryRigidTransform.prepareCompose(frame(id, link.id))({ position: centre, rotation: TRIAL_ORIGIN.rotation }).position };
  }));
}
