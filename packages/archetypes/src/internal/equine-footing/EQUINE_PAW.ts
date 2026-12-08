import type { IEquinePawShape } from "./IEquinePawShape";

/**
 * A pawing stroke's reach ahead of and drag behind the hoof's place and its
 * swing's height, metres; the trunk's settle while pawing: authored.
 */
export const EQUINE_PAW: Readonly<IEquinePawShape> = {
  reach: 0.12,
  drag: 0.08,
  lift: 0.12,
  settle: 0.02,
};
