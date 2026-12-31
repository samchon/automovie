import type { ISpokedWheelBuild } from "../../vehicle-structures/ISpokedWheelBuild";
import type { IPartSolid } from "./IPartSolid";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";

/** A wheel that one can look through, laid in the model's rest frame. */
export interface ISpokedWheelForm {
  /** Its middle, on the axle. */
  readonly centre: PartPoint;

  /** Radius over the tyre, metres. */
  readonly radius: PartMeasure;

  /** How it is built, metres, and how many spokes it has. */
  readonly build: Readonly<ISpokedWheelBuild<PartMeasure>>;

  /** What its tyre, its rim with the hub, and its spokes are made of. */
  readonly materials: Readonly<Record<"tyre" | "rim" | "spoke", IPartSolid["material"]>>;

  /** What each of the three weighs. Absent, their volumes at the densities of their materials. */
  readonly weights?: Readonly<Partial<Record<"tyre" | "rim" | "spoke", IPartSolid["weight"]>>>;

  /** What each of the three is painted, `#rrggbb`. Absent, its bare material shows. */
  readonly colors?: Readonly<Partial<Record<"tyre" | "rim" | "spoke", string>>>;
}
