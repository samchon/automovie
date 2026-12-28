import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { LECTERN_UNITS } from "./LECTERN_UNITS";

type Dimension = AutoMovieArchetypeLectern.Dimension;

/** The sloping reading board leaves space between the four walls of the hollow cabinet. */
export const LECTERN_DRAW: IAutoMovieModelDraw<Dimension> = {
  family: "lectern",
  units: LECTERN_UNITS,
  limits: {
    ...authoredLimits<Dimension>(LECTERN_UNITS, {
      width: "The cabinet spans both side panels.",
      height: "The reading board stands above the floor.",
      depth: "The reading surface extends towards the speaker.",
      panel: "Each cabinet panel has thickness.",
      slab: "The reading surface has thickness.",
      mass: "Weigh the empty lectern.",
    }),
    slope: {
      ...angleLimit<Dimension>(0, 90, "Papers lie on the reading surface."),
      open: "maximum",
    },
  },
  laws: {
    run: projected("depth", "slope"),
    pitch: { operator: "-", left: 90, right: { dimension: "slope" } },
    rise: projected("depth", "pitch"),
    seat: projected("slab", "slope"),
  },
  constraints: [
    {
      terms: { height: 1, rise: -1, seat: -1, panel: -2 },
      minimum: 0,
      open: "minimum",
      reason: "The cabinet is hollow at its lower front. Leave positive clear height below the reading board.",
    },
    {
      terms: { run: 1, panel: -2 },
      minimum: 0,
      open: "minimum",
      reason: "The cabinet is hollow from front to back. Leave positive clear depth between the panels.",
    },
    {
      terms: { width: 1, panel: -2 },
      minimum: 0,
      open: "minimum",
      reason: "The cabinet is hollow between its sides. Leave positive clear width between the panels.",
    },
  ],
};
