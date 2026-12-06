import type { AutoMovieArchetypeSkateboard } from "../../sport/AutoMovieArchetypeSkateboard";

export interface ISkateboardModel {
  name: AutoMovieArchetypeSkateboard.Model;
  figures: Readonly<Record<"width" | "length" | "wheelbase", number>>;
}
