import type { AutoMovieArchetypeRopeLine } from "../../../../templates/props/AutoMovieArchetypeRopeLine";

export const ROPE_LINE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeRopeLine.Model, Readonly<Pick<AutoMovieArchetypeRopeLine.IParams, "id" | AutoMovieArchetypeRopeLine.Dimension>>>
> = {
  rope: { id: "rope", length: 9, diameter: 0.02, linearMass: 0.25 },
  lace: { id: "lace", length: 1.2, diameter: 0.004, linearMass: 0.00175 },
};
