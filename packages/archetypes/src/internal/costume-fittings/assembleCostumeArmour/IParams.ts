import type { IWearer } from "./IWearer";
import type { Slot } from "./Slot";
import type { Model } from "./Model";

/**
 * A selection of separate models and their wearer.
 */
export interface IParams {
  /*
   * The performer's scene identity.
   */
  subject: string;

  /*
   * The performer's body, read at its rest to find each covered segment.
   */
  body: IWearer;

  /*
   * At most one independent and anatomically corresponding model per bone.
   */
  pieces: Readonly<Partial<Record<Slot, Model>>>;
}
