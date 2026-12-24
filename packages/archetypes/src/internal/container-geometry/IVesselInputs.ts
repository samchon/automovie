import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";

/** What every vessel's declaration takes: its sizes and whose they are. */
export interface IVesselInputs extends Partial<
  Record<AutoMovieArchetypeVessel.Dimension, number>
> {
  location?: AutoMovieArchetypeVessel.IParams["location"];
  id?: string;
  sizes?: "published" | "specimen";
  model?: AutoMovieArchetypeVessel.Model;
  colors?: Readonly<Partial<Record<"body", string>>>;
}
