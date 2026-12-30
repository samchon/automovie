import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { ITackForm } from "./ITackForm";

/** One stirrup and the saddle's bar it hangs from. */
export interface IDeclareStirrupProps
  extends Pick<
    AutoMovieArchetypeEquid.IRiding,
    "stirrupWidth" | "stirrupDrop" | "letOut" | "takeUp" | "swing" | "segments"
  > {
  /** The side it hangs on. */
  side: "left" | "right";

  /** The iron's and the leather's own sizes. */
  fit: AutoMovieArchetypeEquid.IFittings["stirrup"];

  /** How far apart the two sides' bars lie, metres. */
  across: number;

  /** Height of the bar its leather hangs from over the back, metres. */
  barHeight: number;

  /** Height of the tread's top over the back, metres; negative below it. */
  treadHeight: ITackForm.Bound<number>;

  /** Where the tread and the leather's runs lie, ahead of the saddle's middle. */
  ahead: number;

  /** The leather's colour. */
  color: string;

  /** The iron's colour. */
  metal: string;
}
