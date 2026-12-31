import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNeck } from "./IHumanNeck";

/** The form of the trunk as it is laid on one person's joints. The head and the trunk both draw its neck. */
export interface IHumanTrunk {
  readonly form: IHumanLimbForm;
  /** Points between which the places of the form are counted, in millimetres. */
  readonly way: readonly AutoMovieVector3Tuple[];
  readonly neck: IHumanNeck;
  /** Shoulder and upper arm bones on which the trunk rests, even when it is drawn without the arms. */
  readonly shoulderJoints?: Readonly<Record<string, AutoMovieVector3Tuple>>;
  /** Fitted endpoints of the tape from the side neck to the bust, in bones and degrees. */
  readonly bust?: {
    /** The actual station used by the tape, including a chest without a mound. */
    readonly place?: number;
    readonly turn: number;
    readonly side: { readonly place: number; readonly turn: number };
  };
  /** Its fitted skin. */
  readonly tube: IHumanLimbTube;
  /** What laying it took: fits of the whole trunk, one for each level of the bust, their rounds, and the chests that they tried. */
  readonly effort?: { readonly fits: number; readonly rounds: number; readonly trials: number };
}
