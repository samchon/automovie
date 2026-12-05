import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";
import type { AssembleCostumeArmourModel } from "./AssembleCostumeArmourModel";

/**
 * A selection of separate models and their wearer.
 */
export interface IAssembleCostumeArmourParams {
  /**
   * The performer's scene identity.
   */
  subject: string;

  /**
   * The performer's body, read at its rest to find each covered segment.
   */
  body: IAssembleCostumeArmourWearer;

  /**
   * At most one independent and anatomically corresponding model per bone.
   */
  pieces: Readonly<Partial<Record<AssembleCostumeArmourSlot, AssembleCostumeArmourModel>>>;
}
