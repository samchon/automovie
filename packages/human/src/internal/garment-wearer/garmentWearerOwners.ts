import { pickHumanSurfaceOwners } from "../skin-rig/pickHumanSurfaceOwners";

const WORN: ReadonlySet<string> =
  pickHumanSurfaceOwners(
    ({ region }) => region === "trunk" || region === "leg",
  );

/**
 * Which owners a tape of the trunk goes round: the trunk, and the legs, which
 * carry the skin of the hips. A wrist can cross the plane of a waist tape.
 */
export function garmentWearerOwners(owners: readonly string[]): boolean[] {
  return owners.map((name) => WORN.has(name));
}
