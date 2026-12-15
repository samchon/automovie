import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";

/** Radius in metres, optionally bounded over chords in the same frame. */
export interface IHumanGlobeRadius {
  (x: number, y: number, z: number): number;
  readonly bound?: IHumanGlobeRadiusBound;
}
