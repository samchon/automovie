import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BOARD_BANDS } from "./BOARD_BANDS";
import { BOARD_FORMS } from "./BOARD_FORMS";
import { BOARD_SIZES } from "./BOARD_SIZES";
import { BOARD_UNITS } from "./BOARD_UNITS";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";
import { declareBoard } from "./declareBoard";

type Dimension = AutoMovieArchetypeBoard.Dimension;

/** A board may stand on the floor's line. */
const MOUNT: IAutoMovieModelLimit<Dimension> = {
  unit: "m",
  required: true,
  minimum: 0,
  maximum: null,
  source: "The board's bottom edge hangs at or above the floor.",
};

/** Declare a board on a wall, with a tray along its foot or without one. */
export function createBoardArchetype(
  params: AutoMovieArchetypeBoard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoard.Affordance, Dimension> {
  const form: AutoMovieArchetypeBoard.IForm =
    params.form ?? BOARD_FORMS[params.kind];
  const published: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    params.form === undefined ? BOARD_BANDS[params.kind] : {};
  const sheet: readonly Dimension[] =
    params.form === undefined ? ["width", "height"] : [];
  const own: readonly Dimension[] = [
    "width",
    "height",
    "depth",
    "mount",
    "mass",
    ...(form.tray ? (["tray", "trayHeight"] as const) : []),
  ];
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const size of own)
    if (published[size] === undefined && !sheet.includes(size))
      limits[size] =
        size === "mount"
          ? MOUNT
          : authoredLimit(BOARD_UNITS[size], `The board has a ${size}.`);
  return declareBoard(form, params, {
    family: "board",
    units: BOARD_UNITS,
    seed,
    fixed: form.tray
      ? { ...params, trayHeight: params.trayHeight ?? FIXTURE_SIZES.board.trayHeight }
      : params,
    limits,
    choices: {
      ...(params.form === undefined
        ? {
            source: specimenChoice<Dimension>(
              params.source,
              published,
              BOARD_UNITS,
              { mount: MOUNT },
              {
                fixes: sheet,
                choices: {
                  size: {
                    value: params.size,
                    options: Object.fromEntries(
                      Object.entries(BOARD_SIZES[params.kind]).map(
                        ([row, figures]) => [row, { figures }],
                      ),
                    ),
                  },
                },
              },
            ),
          }
        : {}),
      parts: foreignSizes(BOARD_UNITS, own),
    },
  });
}
