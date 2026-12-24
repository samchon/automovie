import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

/** The rig that a staging of the trial states in place for a body. */
export function readRig(staging: IAutoMovieStaging, body: string): IAutoMovieRig {
  const rig = staging.bodies.find(({ id }) => id === body)?.rig;
  assert.ok(rig !== undefined && "links" in rig, `${body} has no rig in place`);
  return rig;
}
