import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { withReference } from "../authored-measures/withReference";
import { dressModel } from "../detail-forms/dressModel";
import { LECTERN_DRESS } from "./LECTERN_DRESS";
import { LECTERN_REFERENCE } from "./LECTERN_REFERENCE";
import { LECTERN_UNITS } from "./LECTERN_UNITS";
import { declareLectern } from "./declareLectern";
import { lecternCabinet } from "./lecternCabinet";

/** A wooden lectern whose reading surface slopes down toward `+Z`. */
export function createLecternArchetype(
  { detail, ...params }: AutoMovieArchetypeLectern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLectern.Affordance,
  Dimension
> {
  return dressModel(declareLectern(
    params,
    withReference<Dimension>(
      {
        family: "lectern",
        units: LECTERN_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(LECTERN_UNITS, {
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
            reason: "The cabinet is hollow at its lower front.",
          },
          {
            terms: { run: 1, panel: -2 },
            minimum: 0,
            reason: "The cabinet is hollow from front to back.",
          },
          {
            terms: { width: 1, panel: -2 },
            minimum: 0,
            reason: "The cabinet is hollow between its sides.",
          },
        ],
      },
      LECTERN_REFERENCE,
    ),
  ), detail, LECTERN_DRESS, () => [lecternCabinet()]);
}

type Dimension = AutoMovieArchetypeLectern.Dimension;
