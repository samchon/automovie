import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeCraftTool.Dimension>;

const TIP: Row = {
  terms: { radius: 1, tipRadius: -1 },
  minimum: 0,
  reason: "The tip is no thicker than its shaft.",
};
const HELD: Row = {
  terms: { length: 1, grip: -1, tipLength: -1 },
  minimum: 0,
  reason: "The hand holds the shaft behind its tip.",
};

/** The rows that divide a craft tool's length or order the widths of its profile. */
export const CRAFT_TOOL_CONSTRAINTS: Readonly<
  Record<AutoMovieArchetypeCraftTool.Kind, readonly Row[]>
> = {
  paintbrush: [
    TIP,
    {
      terms: { length: 1, grip: -1, tipLength: -1, ferrule: -1 },
      minimum: 0,
      reason: "The hand holds the shaft behind its ferrule.",
    },
  ],
  baton: [TIP, HELD],
  needle: [
    TIP,
    HELD,
    {
      terms: { length: 1, eye: -1, radius: -2, tipLength: -1 },
      minimum: 0,
      reason: "The needle has a shaft between its eye and its point.",
    },
  ],
  knittingNeedle: [
    TIP,
    HELD,
    {
      terms: { stitch: 1, tipLength: -1 },
      minimum: 0,
      reason: "A stitch sits behind the point.",
    },
  ],
  loopTool: [
    {
      terms: { length: 1, grip: -1, loop: -2, wire: -2 },
      minimum: 0,
      reason: "The hand holds the shaft behind the loop.",
    },
    {
      terms: { loop: 1, wire: -1 },
      minimum: 0,
      reason: "The wire stands round an open loop.",
    },
  ],
};
