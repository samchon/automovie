import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { prepareHumanMasterPackedSurface } from "./prepareHumanMasterPackedSurface";

/** The neutral surface that the package registers for one person, with its skeleton and options. */
export function prepareHumanMasterSurface(
  person: Pick<IHumanTestPerson, "params">,
): IRegisteredHumanConstruction {
  const { mesh, ...construction } = prepareHumanMasterPackedSurface(person);
  // The public skin entry reads plain arrays.
  return {
    ...construction,
    mesh: {
      positions: Array.from(mesh.positions),
      indices: Array.from(mesh.indices),
      coordinates: Array.from(mesh.coordinates),
      owners: mesh.owners,
    },
  };
}
