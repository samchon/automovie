import type { Joint } from "./Joint";
import type { Place } from "./Place";
import type { Site } from "./Site";
import type { Solid } from "./Solid";

/** One member of a declared part. */
export interface Member {
  readonly on?: string;
  readonly mount?: Place;
  readonly joint?: Joint;
  readonly solids?: Readonly<Record<string, Solid>>;
  readonly sites?: Readonly<Record<string, Site>>;
  readonly ports?: Readonly<Record<string, Place>>;
}
