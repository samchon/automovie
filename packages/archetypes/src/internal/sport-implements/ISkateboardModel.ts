import type { AutoMovieArchetypeSkateboard } from "../../sport/equipment/AutoMovieArchetypeSkateboard";

export interface ISkateboardModel {
  name: AutoMovieArchetypeSkateboard.Model;
  figures: Readonly<Record<"width" | "length" | "wheelbase", number>>;
}
