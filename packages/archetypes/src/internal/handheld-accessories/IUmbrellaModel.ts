import type { AutoMovieArchetypeUmbrella } from "../../props/household/AutoMovieArchetypeUmbrella";

export interface IUmbrellaModel {
  name: AutoMovieArchetypeUmbrella.Model;
  figures: Readonly<Record<"length" | "canopy" | "mass", number>>;
}
