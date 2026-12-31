import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeBoard } from "../../../templates/architecture/AutoMovieArchetypeBoard";
import { BOARD_CONSTANTS } from "./BOARD_CONSTANTS";
const { BOARD_BANDS, BOARD_COLORS, BOARD_FORMS, BOARD_REFERENCE, BOARD_SIZES, BOARD_UNITS } = BOARD_CONSTANTS;

type Dimension = AutoMovieArchetypeBoard.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const TRAY_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

const DEFAULT_SIZE: Readonly<Record<AutoMovieArchetypeBoard.Kind, AutoMovieArchetypeBoard.Size>> = {
  whiteboard: "48-15/32x72-1/2",
  blackboard: "4x6ft",
  noticeBoard: "4x5ft",
};

/** Declare a wall-mounted whiteboard, blackboard or notice board as a reusable part. */
export function declareBoardPart(
  params: AutoMovieArchetypeBoard.IPartParams = { kind: "whiteboard" },
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "whiteboard";
  const form = params.form ?? BOARD_FORMS[kind];
  const source = params.source ?? "published";
  const bands = params.form === undefined && source === "published" ? BOARD_BANDS[kind] : {};
  const sheets = BOARD_SIZES[kind] as Readonly<Partial<Record<string, { readonly height: number; readonly width: number }>>>;
  const sheet = params.form === undefined && source === "published" ? sheets[params.size ?? DEFAULT_SIZE[kind]] : undefined;
  const ref = BOARD_REFERENCE[kind];

  const width: M = params.width ?? sheet?.width ?? 1.2;
  const height: M = params.height ?? sheet?.height ?? 0.9;
  const depth: M = params.depth ?? bands.depth?.value ?? 0.016;
  const mount: M = params.mount ?? bands.mount?.value ?? ("mount" in ref ? ref.mount : 0.915);
  const tray: M = params.tray ?? bands.tray?.value ?? 0.08;
  const trayHeight: M = params.trayHeight ?? ("trayHeight" in ref ? ref.trayHeight : 0.02);
  const mass: M = params.mass ?? ref.mass;

  const boardColor = params.colors?.board ?? form.color;
  const trayColor = params.colors?.tray ?? BOARD_COLORS.tray;
  const boardMidY: M = sum([mount, mul([0.5, height])]);

  const faceSite = AutoMovieArchetypeContact.pad({
    width,
    depth: height,
    frame: AutoMovieArchetypeLocalFrame.facing([0, boardMidY, depth], [0, 0, 1], [1, 0, 0]),
  });
  const topSite = form.tray
    ? AutoMovieArchetypeContact.edge({
        length: width,
        frame: AutoMovieArchetypeLocalFrame.facing([0, sum([mount, mul([0.5, trayHeight])]), tray], [0, 1, 0], [1, 0, 0]),
      })
    : undefined;

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
    board: { frame: AutoMovieArchetypeLocalFrame.turns([0, boardMidY, mul([0.5, depth])], []), accepts: "support" },
    face: { frame: faceSite.frame, accepts: "support" },
    ...(topSite === undefined
      ? {}
      : {
          tray: { frame: AutoMovieArchetypeLocalFrame.turns([0, mount, mul([0.5, tray])], []), accepts: "support" },
          top: { frame: topSite.frame, accepts: "support" },
        }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    board: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width, height, depth }, material: "composite", color: boardColor, weight: { type: "allocated", share: 1 } },
        ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
        drawing: BOARD_DRAWING,
      }),
    ),
    ...(form.tray
      ? {
          tray: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: { shape: { type: "box", width, height: trayHeight, depth: tray }, material: "composite", color: trayColor, weight: { type: "allocated", share: 1 } },
              ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
              drawing: TRAY_DRAWING,
            }),
          ),
        }
      : {}),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    board: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "board"), AutoMovieArchetypePart.ref("board", "origin")),
    ...(form.tray
      ? { tray: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "tray"), AutoMovieArchetypePart.ref("tray", "origin")) }
      : {}),
  };
  const sitesMap: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = { face: faceSite, ...(topSite === undefined ? {} : { top: topSite }) };
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sitesMap));
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    face: AutoMovieArchetypePart.ref("frame", "face"),
    ...(topSite === undefined ? {} : { top: AutoMovieArchetypePart.ref("frame", "top") }),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    face: AutoMovieArchetypePart.ref("frame", "face"),
    ...(topSite === undefined ? {} : { top: AutoMovieArchetypePart.ref("frame", "top") }),
  };

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, mount, mass, ...(form.tray ? { tray, trayHeight } : {}) })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: AutoMovieArchetypeDraw.limitPositive("m", "The board has a width."),
    height: AutoMovieArchetypeDraw.limitPositive("m", "The board has a height."),
    depth: AutoMovieArchetypeDraw.limitPositive("m", "The board has a depth."),
    mount: { unit: "m", minimum: 0, maximum: null, source: "The board's bottom edge hangs at or above the floor." },
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The board has a mass."),
    ...(form.tray
      ? {
          tray: AutoMovieArchetypeDraw.limitPositive("m", "The board tray has a projection."),
          trayHeight: AutoMovieArchetypeDraw.limitPositive("m", "The board tray has a front height."),
        }
      : {}),
  };

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "board",
      units: BOARD_UNITS,
      bands,
      fixed: numeric,
      limits,
    }),
    uses,
    joins,
    ports,
    sites,
    totalKg: mass,
  });
}
