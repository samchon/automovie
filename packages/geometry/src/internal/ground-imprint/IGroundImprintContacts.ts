import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";

export interface IGroundImprintContacts {
  stamps: IGroundImprintStamp[];
  prints: AutoMovieGeometryGroundImprint.IPrint[];
  sinks: ((t: number) => number)[];
}
