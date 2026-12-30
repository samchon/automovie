import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";

type Dimension = AutoMovieArchetypeSwing.Dimension;

/** Seat clearance, spacing between the posts and the suspended share of the mass. */
export const SWING_FIT: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { clearance: 1, thickness: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The seat hangs clear of the ground.",
  },
  {
    terms: { pivot: 1, clearance: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The seat hangs below its pivot.",
  },
  {
    terms: { pivot: 1, beamDiameter: -0.5 },
    minimum: 0,
    open: "minimum",
    reason: "The posts carry the beam.",
  },
  {
    terms: { sideAllowance: 1, postDiameter: -0.5, chainDiameter: -0.5 },
    minimum: 0,
    reason: "The seat and its chains hang between the posts.",
  },
  {
    terms: { mass: 1, seatMass: -1 },
    minimum: 0,
    reason: "The seat is a part of the swing's mass.",
  },
];
