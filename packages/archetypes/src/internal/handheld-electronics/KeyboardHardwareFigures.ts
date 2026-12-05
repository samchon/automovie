import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";

/**
 * A model's read figures, by dimension.
 */
export type KeyboardHardwareFigures = Readonly<Partial<Record<KeyboardHardwareDimension, number>>>;
