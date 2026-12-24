import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPartnerHold } from "./IPartnerHold";

/** One touch that joins two hands, seen from both of them. */
export interface ITouchPair {
  readonly lead: ITouchPair.ISide;
  readonly follow: ITouchPair.ISide;
}

/** Companion types of {@link ITouchPair}. */
export namespace ITouchPair {
  export interface ISide {
    readonly hold: IPartnerHold;
    /** The act that this hand belongs to, empty for a hand whose body has none. */
    readonly parts: readonly IHumanAction.Part[];
    /** The site of the joined surface on this hand. */
    readonly surface: string;
    /** Whether this body declares the touch. A hand that does not is taken along. */
    readonly declared: boolean;
  }
}
