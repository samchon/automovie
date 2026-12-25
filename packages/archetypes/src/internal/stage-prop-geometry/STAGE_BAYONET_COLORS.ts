import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";

/** Authored colors of a socket bayonet, which its author may replace. */
export const STAGE_BAYONET_COLORS: Readonly<
  Record<AutoMovieArchetypeStageBayonet.Colored, string>
> = {
  socket: "#8d9096",
  blade: "#c4c7cc",
};
