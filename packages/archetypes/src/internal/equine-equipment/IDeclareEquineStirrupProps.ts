import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/** One stirrup and the saddle's bar it hangs from. */
export interface IDeclareEquineStirrupProps
  extends Pick<
    AutoMovieArchetypeEquine.IRiding,
    "stirrupWidth" | "stirrupDrop" | "letOut" | "takeUp" | "swing" | "segments"
  > {
  /** The side it hangs on. */
  side: "left" | "right";

  /** The iron's and the leather's own sizes. */
  fit: AutoMovieArchetypeEquine.IFittings["stirrup"];

  /** How far apart the two sides' bars lie, metres. */
  across: number;

  /** The saddle's middle behind the trunk's, metres. */
  saddleBehind: number;

  /** Height of the bar its leather hangs from over the back, metres. */
  barHeight: number;

  /** Height of the tread's top over the back, metres; negative below it. */
  treadHeight: number;

  /** Where the tread and the leather's runs lie, ahead of the saddle's middle. */
  ahead: number;

  /** The leather's colour. */
  color: string;

  /** The iron's colour. */
  metal: string;
}
