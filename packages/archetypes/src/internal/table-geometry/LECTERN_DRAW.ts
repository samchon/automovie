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
      reason: "The cabinet needs positive clear height under the lower edge.",
    },
    {
      terms: { run: 1, panel: -2 },
      minimum: 0,
      open: "minimum",
      reason: "The cabinet needs positive clear depth between its front and back.",
    },
    {
      terms: { width: 1, panel: -2 },
      minimum: 0,
      open: "minimum",
      reason: "The cabinet needs positive clear width between its sides.",
    },
  ],
};
