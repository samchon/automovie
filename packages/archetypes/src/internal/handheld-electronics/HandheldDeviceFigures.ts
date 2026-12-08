import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";

/**
 * Finite case dimensions and mass supplied by one catalogue entry, in the
 * producer's units.
 */
export type HandheldDeviceFigures = Readonly<Partial<Record<HandheldDeviceDimension, number>>>;
