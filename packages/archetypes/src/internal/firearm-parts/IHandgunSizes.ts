import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import type { IObjectPart } from "../object-parts/IObjectPart";

/** The sizes that every handgun has, metres. */
export interface IHandgunSizes
  extends Readonly<
    Record<
      Exclude<
        AutoMovieArchetypeHandgun.Dimension,
        "barrel" | "ball" | "load" | "mass" | "triggerTravel"
      >,
      IObjectPart.Measure
    >
  > {
  /** The trigger's travel, a plain number because the sear is coupled to it. */
  readonly triggerTravel: number;
}
