import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieRig,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";

/**
 * Put a declared rig together from its fields.
 *
 * The access to a declaration gives one field at a time and leaves out the places in the
 * file, so each field is read once.
 */
export function readDeclaredRig(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieRig>,
): IMadeRig {
  const links = member.field("links");
  const joints = member.field("joints");
  const channels = member.field("channels");
  const couplings = member.field("couplings");
  const shares = member.field("shares");
  const sites = member.field("sites");
  const restPairs = member.field("restPairs");
  const ends = member.field("ends");
  const carriers = member.field("carriers");
  const symmetries = member.field("symmetries");
  const loose = member.field("loose");
  const materials = member.field("materials");
  const relations = member.field("relations");
  const landmarks = member.field("landmarks");
  const sounds = member.field("sounds");
  const habits = member.field("habits");
  const rig: IAutoMovieCompilerQueryContext.IData<IMadeRig> = {
    type: "rig",
    id: member.id,
    links: links?.value ?? [],
    ...(joints?.value && { joints: joints.value }),
    ...(channels?.value && { channels: channels.value }),
    ...(couplings?.value && { couplings: couplings.value }),
    ...(shares?.value && { shares: shares.value }),
    ...(sites?.value && { sites: sites.value }),
    ...(restPairs?.value && { restPairs: restPairs.value }),
    ...(ends?.value && { ends: ends.value }),
    ...(carriers?.value && { carriers: carriers.value }),
    ...(symmetries?.value && { symmetries: symmetries.value }),
    ...(loose?.value && { loose: loose.value }),
    ...(materials?.value && { materials: materials.value }),
    ...(relations?.value && { relations: relations.value }),
    ...(landmarks?.value && { landmarks: landmarks.value }),
    ...(sounds?.value && { sounds: sounds.value }),
    ...(habits?.value && { habits: habits.value }),
  };
  // The access marks all of it as read-only, which the rig's own type leaves to its reader.
  return rig as unknown as IMadeRig;
}
