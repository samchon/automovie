import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanLandmarkDomain } from "./IHumanLandmarkDomain";
import type { IHumanLoftDomain } from "./IHumanLoftDomain";

/** One parent-first declaration. Only its ordinal within this definition identifies it. */
export interface IHumanAnatomicalDatum {
  /** Diagnostic label. Distinct declarations may share it. */
  readonly label: string;
  /**
   * Earlier declaration ordinal, or null for a root.
   *
   * @type int64
   * @minimum 0
   */
  readonly parent: number | null;
  /**
   * Output ordinal under the same parent.
   *
   * @type int64
   * @minimum 0
   */
  readonly slot: number;
  /** Explicit clinical segment key in the supplied frame table. */
  readonly segment: string;
  /** Side of this occurrence, independent of the producer's side. */
  readonly side: "left" | "right" | "midline";
  /** Reflection is allowed only when the producer declares symmetry. */
  readonly mirror: boolean;
  /** Joint carrying the rest datum. A surface may have other skin influences. */
  readonly joint: AutoMovieHumanoidBone;
  readonly domain: IHumanLandmarkDomain | IHumanLoftDomain;
}
