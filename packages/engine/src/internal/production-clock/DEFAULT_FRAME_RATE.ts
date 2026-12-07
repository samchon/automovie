/**
 * Frames per second of the engine's clock when a caller states no rate: 24,
 * the theatrical sound-film rate.
 *
 * A check that samples a motion without a stated rate reads every frame this
 * clock displays, so an event that lasts one displayed frame is observed.
 */
export const DEFAULT_FRAME_RATE: number = 24;
