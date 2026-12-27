import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { withReference } from "../authored-measures/withReference";
import { dressModel } from "../detail-forms/dressModel";
import { HIGH_CHAIR_DRESS } from "./HIGH_CHAIR_DRESS";
import { HIGH_CHAIR_REFERENCE } from "./HIGH_CHAIR_REFERENCE";
import { HIGH_CHAIR_TRAY_REFERENCE } from "./HIGH_CHAIR_TRAY_REFERENCE";
import { HIGH_CHAIR_UNITS } from "./HIGH_CHAIR_UNITS";
import { declareHighChair } from "./declareHighChair";

type Dimension = AutoMovieArchetypeHighChair.Dimension;

const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { seatHeight: 1, shell: -1, leg: -0.5 },
    minimum: 0,
    reason: "The legs stand under the seat.",
  },
  {
    terms: { height: 1, seatHeight: -1, sideHeight: -1 },
    minimum: 0,
    reason: "The back stands higher than the sides.",
  },
];

const TRAY_FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { seatDepth: 1, trayRoom: -1 },
    minimum: 0,
    reason: "The tray lies on the sides before the child.",
  },
  {
    terms: { trayWidth: 1, seatWidth: -1 },
    minimum: 0,
    reason: "The tray reaches from side to side.",
  },
];

/** A high chair whose legs splay from the seat's corners to its footprint. */
export function createHighChairArchetype(
  { detail, ...params }: AutoMovieArchetypeHighChair.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighChair.Affordance,
  Dimension
> {
  const { colors: _colors, tray: trayed, ...fixed } = params;
  const tray: boolean = trayed === true;
  return dressModel(
    declareHighChair(
      params,
      withReference<Dimension>(
        {
          family: "highChair",
          units: HIGH_CHAIR_UNITS,
          seed,
          fixed,
          limits: authoredLimits<Dimension>(HIGH_CHAIR_UNITS, {
            mass: "Weigh the empty high chair.",
          }),
          constraints: tray ? [...FITS, ...TRAY_FITS] : FITS,
          choices: {
            tray: {
              value: tray ? "with" : "without",
              options: {
                with: {
                  limits: tray
                    ? {}
                    : foreignLimits<Dimension>(
                        HIGH_CHAIR_UNITS,
                        [],
                        Object.keys(HIGH_CHAIR_TRAY_REFERENCE) as Dimension[],
                        "A tray has it.",
                      ),
                },
                without: {},
              },
            },
          },
        },
        tray
          ? { ...HIGH_CHAIR_REFERENCE, ...HIGH_CHAIR_TRAY_REFERENCE }
          : HIGH_CHAIR_REFERENCE,
      ),
    ),
    detail,
    HIGH_CHAIR_DRESS,
  );
}
