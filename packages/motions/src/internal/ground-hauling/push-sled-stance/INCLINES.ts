import type { INCLINESEntryItem } from "./INCLINESEntryItem";

/**
 * The torso's flexion from upright standing at the subject's hip, midway and
 * shoulder handle heights, degrees, at the highest push force (Lim, Case and
 * D'Souza 2016, motion capture means). The study gives the midway handle no
 * height; it is read as halfway between the hip and the shoulder.
 */
export const INCLINES: Readonly<Record<INCLINESEntryItem, number>> = {
  hip: 45.0,
  midway: 26.9,
  shoulder: 18.7,
};
