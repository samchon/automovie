import type { IAutoMovieMotionHumanProp } from "./human/templates/interaction/IAutoMovieMotionHumanProp";

/**
 * Supplied sewn panel with named rims and an optional cuff transfer.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionIndexedCloth
  extends Readonly<IAutoMovieMotionHumanProp.IIndexedSoftCloth> {}
