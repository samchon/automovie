import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

type Dimension = AutoMovieArchetypeSeesaw.Dimension;

/** Beam clearance, handle order and the moving share of the mass. */
export const SEESAW_FIT: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { pivot: 1, beamDepth: -0.5 },
    minimum: 0,
    open: "minimum",
    reason: "The beam rocks above the ground.",
  },
  {
    terms: { length: 1, postWidth: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The beam reaches beyond its post.",
  },
  // An order along the beam: two handles past one another are apart too.
  {
    terms: {
      length: 1,
      seatDepth: -2,
      handleInset: -2,
      handleDiameter: -1,
    },
    minimum: 0,
    open: "minimum",
    reason: "The two handles stand on their own sides of the pivot.",
  },
  // The holds lie on the bar's axis, level with the post's top, so they
  // touch the post even where they cross it.
  {
    terms: { gripOffset: 1, gripLength: -0.5, handleDiameter: -0.5 },
    minimum: 0,
    reason: "Each hand holds the bar on its own side of the post.",
  },
  {
    terms: { mass: 1, beamMass: -1 },
    minimum: 0,
    reason: "The beam is a part of the seesaw's mass.",
  },
];
