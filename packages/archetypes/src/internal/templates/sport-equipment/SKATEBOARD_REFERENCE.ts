import type { AutoMovieArchetypeSkateboard } from "../../../templates/sport/equipment/AutoMovieArchetypeSkateboard";

export const SKATEBOARD_REFERENCE: Readonly<Record<AutoMovieArchetypeSkateboard.Free, number>> = {
  thickness: (7 / 16) * 0.0254,
  truck: 55 * 0.001,
  wheel: 52 * 0.001,
  nose: 0.17,
  tail: 0.16,
  kick: 20,
  corner: 0.08,
  pop: 0.03,
  lean: 15,
  pivot: 45,
};
