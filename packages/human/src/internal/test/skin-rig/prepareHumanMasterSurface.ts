import assert from "node:assert/strict";

import { prepareHumanSkinSurface } from "../../model/prepareHumanSkinSurface";
import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { createRegisteredHumanSurvey } from "../people/createRegisteredHumanSurvey";

/** The neutral surface that the package registers for one person, with its skeleton and options. */
export function prepareHumanMasterSurface(
  person: Pick<IHumanTestPerson, "params">,
): IRegisteredHumanConstruction {
  const result: ReturnType<typeof prepareHumanSkinSurface> =
    prepareHumanSkinSurface(createRegisteredHumanSurvey(person));
  if (!result.success) assert.fail(result.errors.map(({ reason }) => reason).join("\n"));
  const { mesh, ...construction } = result.value;
  // The public skin entry reads plain arrays.
  return { ...construction, mesh: {
    positions: Array.from(mesh.positions), indices: Array.from(mesh.indices),
    coordinates: Array.from(mesh.coordinates), owners: mesh.owners,
  } };
}
