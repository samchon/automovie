import type {
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { BOARD_BANDS } from "../mounted-fixtures/BOARD_BANDS";
import { BOARD_FORMS } from "../mounted-fixtures/BOARD_FORMS";
import { BOARD_SIZES } from "../mounted-fixtures/BOARD_SIZES";
import { BOARD_UNITS } from "../mounted-fixtures/BOARD_UNITS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { FIXTURE_SIZES } from "../mounted-fixtures/FIXTURE_SIZES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { dressOf } from "../sport-parts/dressOf";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeBoard.Dimension;
type Measure = IStandingBodies.Measure;

const DEFAULT_SIZE: Readonly<Record<AutoMovieArchetypeBoard.Kind, AutoMovieArchetypeBoard.Size>> = {
  whiteboard: "48-15/32x72-1/2",
  blackboard: "4x6ft",
  noticeBoard: "4x5ft",
};

const KIND_REFERENCE: Readonly<Record<AutoMovieArchetypeBoard.Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
  whiteboard: { mass: 18 },
  blackboard: { mount: 0.8, mass: 24 },
  noticeBoard: { mount: 1.2, mass: 8 },
};

const MOUNT_LIMIT: IAutoMovieModelLimit<Dimension> = {
  unit: "m",
  required: true,
  minimum: 0,
  maximum: null,
  source: "The board's bottom edge hangs at or above the floor.",
};

/** Declare a wall-mounted whiteboard, blackboard or notice board as a reusable part. */
export function declareBoardPart(
  params: AutoMovieArchetypeBoard.IPartParams = { kind: "whiteboard" },
): IAutoMoviePartAssembly {
  const {
    kind = "whiteboard",
    form: customForm,
    source = "published",
    size,
    colors: chosen,
    ...stated
  } = params;
  const form: AutoMovieArchetypeBoard.IForm = customForm ?? BOARD_FORMS[kind];
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    customForm === undefined && source === "published" ? BOARD_BANDS[kind] : {};
  const sheets: Readonly<Partial<Record<AutoMovieArchetypeBoard.Size, Readonly<Partial<Record<Dimension, number>>>>>> =
    BOARD_SIZES[kind];
  const sheet: Readonly<Partial<Record<Dimension, number>>> =
    customForm === undefined && source === "published"
      ? sheets[size ?? DEFAULT_SIZE[kind]]!
      : {};
  const defaults: Readonly<Partial<Record<Dimension, number>>> = {
    ...(customForm === undefined ? KIND_REFERENCE[kind] : {}),
    ...sheet,
    ...(form.tray ? { trayHeight: FIXTURE_SIZES.board.trayHeight } : {}),
  };
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: authoredLimit("m", "The board has a width."),
    height: authoredLimit("m", "The board has a height."),
    depth: authoredLimit("m", "The board has a depth."),
    mount: MOUNT_LIMIT,
    mass: authoredLimit("kg", "The board has a mass."),
    ...(form.tray
      ? {
          tray: authoredLimit("m", "The board tray has a projection."),
          trayHeight: authoredLimit("m", "The board tray has a front height."),
        }
      : {}),
  };
  const boardColor: string = chosen?.board ?? form.color;
  const trayColor: string = chosen?.tray ?? FIXTURE_COLORS.board.tray;
  return declareDrawnPart<Dimension>(
    {
      family: "board",
      units: BOARD_UNITS,
      bands,
      limits,
    },
    sized<Dimension>(defaults, stated),
    ({ width, height, depth, tray, trayHeight, mount, mass }) => {
      const boardMidY: Measure = MEASURE.plus(mount, MEASURE.times(0.5, height));
      const solids: Record<string, IStandingBodies.Solid> = {
        board: {
          shape: { type: "box", width, height, depth },
          at: [0, boardMidY, MEASURE.times(0.5, depth)],
          material: "composite",
          color: boardColor,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.board, "board"),
        },
        ...(form.tray
          ? {
              tray: {
                shape: { type: "box", width, height: trayHeight, depth: tray },
                at: [0, mount, MEASURE.times(0.5, tray)],
                material: "composite",
                color: trayColor,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.board, "tray"),
              },
            }
          : {}),
      };
      const sites: Record<string, IStandingBodies.ISite> = {
        face: padSite([width, height], [0, boardMidY, depth], facing("+z", "+x")),
        ...(form.tray
          ? {
              top: edgeSite(
                width,
                [0, MEASURE.plus(mount, MEASURE.times(0.5, trayHeight)), tray],
                facing("+y", "+x"),
              ),
            }
          : {}),
      };
      return declareStandingBodies({
        base: "body",
        bodies: { body: { solids, sites } },
        totalKg: mass,
      });
    },
  );
}
