import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_HOSPITALITY_COLORS } from "../bar-hospitality/BAR_HOSPITALITY_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pouredStreams } from "../object-parts/pouredStreams";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { tamperPieces } from "./tamperPieces";

type Measure = IObjectPart.Measure;

/**
 * Hollow steel things as wholes, kilograms per cubic metre: the housing with its boiler and
 * pump, the tray, the slotted plate over it and the thin tube of the wand. Estimates.
 */
const HOLLOW = { housing: 257, tray: 600, grid: 1300, wand: 3000 } as const;

/** The bevel of the housing's edges by the width of the machine. */
const BEVEL = 0.03;

/** The outline of the handle by its length and radius: slim at the neck, full under the palm. */
const HANDLE = [
  [0, 0.5], [0.09, 0.9], [0.2, 0.86], [0.42, 1], [0.62, 1], [0.78, 0.95], [0.89, 1], [0.96, 0.92], [1, 0.4],
] as const;

/**
 * An espresso machine facing `+Z`: a back column on a plinth with its cup tray, and an
 * overhanging head with the group, a steam wand and a button. The portafilter is locked into
 * the group with its handle to the front.
 */
export function declareEspressoMachinePart(
  params: AutoMovieArchetypeBarHospitality.IEspressoPartParams,
  reference: AutoMovieArchetypeBarHospitality.IReference["espressoMachine"],
  stock: AutoMovieArchetypeBarHospitality.IEspressoBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...BAR_HOSPITALITY_COLORS.espressoMachine, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.build, params.tamper]);
  const { width, depth, height, plinthHeight: plinth, columnDepth: column, headHeight: head } = size;
  const { basketHeight, trayDepth, trayHeight, wandLength, buttonTravel: travel } = size;
  const half: Measure = scaled<string>(0.5, depth);
  const under: Measure = difference<string>(height, head);
  const group: Measure = scaled<string>(0.5, size.groupDiameter);
  // The group hangs one of its diameters behind the front.
  const spout: Measure = difference<string>(half, size.groupDiameter);
  const seat: Measure = difference<string>(under, size.groupDrop);
  const deep: Measure = scaled<string>(build.cupHeight, basketHeight);
  const middle: Measure = difference<string>(seat, scaled<string>(0.5, deep));
  const cup: Measure = scaled<string>(build.cupOuter, group);
  const foot: Measure = scaled<string>(build.basketFoot.high, deep);
  const handle: Measure = scaled<string>(0.5, size.handleDiameter);
  const near: Measure = scaled<string>(build.gripStart, group);
  const held: Measure = difference<string>(size.handleLength, near);
  const neckStart: Measure = scaled<string>(build.portafilterNeck.from, group);
  const pipe: Measure = scaled<string>(build.spoutRadius, basketHeight);
  const pipeLength: Measure = scaled<string>(build.spoutLength, basketHeight);
  const level: Measure = difference<string>(seat, scaled<string>(1 - build.spoutLength, basketHeight));
  const beside: Measure = scaled<string>(build.spoutPlace, group);
  const tray: Measure = scaled<string>(build.trayWidth, width);
  const grid: Measure = scaled<string>(build.gridHeight, trayHeight);
  const trayTop: Measure = sum<string>(plinth, trayHeight);
  const trayAt: Measure = scaled<string>(0.5, difference<string>(depth, trayDepth));
  const wand: Measure = scaled<string>(0.5, size.wandDiameter);
  const pivot: IObjectPart.Point = [
    scaled<string>(-build.wandPlace, width),
    difference<string>(under, size.wandDiameter),
    spout,
  ];
  const button: Measure = scaled<string>(0.5, size.buttonDiameter);
  const stand: Measure = scaled<string>(build.buttonStand, travel);
  const panel: Measure = sum<string>(under, scaled<string>(0.5, head));

  const steel = (color: string) => ({ matter: "steel", color }) as const;
  const housing = {
    ...steel(colors.body),
    kgPerM3: HOLLOW.housing,
    bevel: scaled<string>(BEVEL, width),
  } as const;
  const locked = { ...steel(colors.filter), on: "portafilter" } as const;
  const spouts = { spoutLeft: beside, spoutRight: scaled<string>(-1, beside) } as const;
  const tamper =
    params.tamper === false
      ? undefined
      : tamperPieces(size, build, colors, { stand: height, on: "tamperLift" });
  const coffee =
    params.stream !== undefined
      ? pouredStreams(
          params.stream,
          Object.fromEntries(
            Object.entries(spouts).map(([name, x]) => [
              name.replace("spout", "coffee"),
              {
                at: [x, difference<string>(level, pipeLength), spout],
                turn: OBJECT_TURNS.Y_TO_NEG_Y,
                on: "portafilter",
              },
            ]),
          ),
        )
      : undefined;
  const slot = (share: number) =>
    ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, y]) => ({
      x: scaled<string>(share + 0.5 * x * build.slotWidth, tray),
      y: scaled<string>(0.5 * y * build.slotLength, trayDepth),
    }));
  const corner = (x: 1 | -1, y: 1 | -1) => ({
    x: scaled<string>(0.5 * x, tray),
    y: scaled<string>(0.5 * y, trayDepth),
  });
  const closed: number = 1 - build.slots.length * build.slotWidth * build.slotLength;

  return declareObjectPart({
    kg,
    pieces: {
      plinth: boxPiece([width, plinth, depth], { ...housing, at: [0, scaled<string>(0.5, plinth), 0] }),
      column: boxPiece([width, difference<string>(under, plinth), column], {
        ...housing,
        at: [
          0,
          scaled<string>(0.5, sum<string>(plinth, under)),
          scaled<string>(0.5, difference<string>(column, depth)),
        ],
      }),
      head: boxPiece([width, head, depth], { ...housing, at: [0, panel, 0] }),
      tray: {
        ...boxPiece([tray, difference<string>(trayHeight, grid), trayDepth], {
          ...steel(colors.dark),
          kgPerM3: HOLLOW.tray,
          at: [
            0,
            sum<string>(plinth, scaled<string>(0.5, difference<string>(trayHeight, grid))),
            trayAt,
          ],
        }),
        drawing: JOINERY_DRESSES.board,
      },
      trayGrid: {
        ...steel(colors.bright),
        kgPerM3: HOLLOW.grid,
        at: [0, difference<string>(trayTop, scaled<string>(0.5, grid)), trayAt],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "extrusion",
          outer: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
          holes: build.slots.map(slot),
          depth: grid,
        },
        volume: product<string>(closed, tray, trayDepth, grid),
      },
      group: rodPiece(group, size.groupDrop, {
        ...steel(colors.dark),
        at: [0, difference<string>(under, scaled<string>(0.5, size.groupDrop)), spout],
        drawing: ROUND_DRESSES.bar,
      }),
      basketFoot: turnedPiece(
        [
          { y: 0, radius: scaled<string>(build.basketFoot.wide, group) },
          { y: foot, radius: cup },
        ],
        { ...locked, at: [0, difference<string>(seat, deep), spout] },
      ),
      basketWall: rodPiece(cup, difference<string>(deep, foot), {
        ...locked,
        bore: scaled<string>(build.cupInner, group),
        at: [0, difference<string>(seat, scaled<string>(0.5, difference<string>(deep, foot))), spout],
        drawing: ROUND_DRESSES.easedRing,
      }),
      spoutBar: rodPiece(pipe, scaled<string>(2, beside), {
        ...locked,
        at: [0, level, spout],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      ...Object.fromEntries(
        Object.entries(spouts).map(([name, x]) => [
          name,
          rodPiece(pipe, pipeLength, {
            ...locked,
            at: [x, difference<string>(level, scaled<string>(0.5, pipeLength)), spout],
          }),
        ]),
      ),
      portafilterNeck: rodPiece(
        scaled<string>(build.portafilterNeck.thick, handle),
        difference<string>(near, neckStart),
        {
          ...locked,
          at: [0, middle, sum<string>(spout, scaled<string>(0.5, sum<string>(neckStart, near)))],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        },
      ),
      portafilterHandle: turnedPiece(
        [handleAt(HANDLE[0]), handleAt(HANDLE[1]), ...HANDLE.slice(2).map(handleAt)],
        {
          ...locked,
          matter: "plastic",
          color: colors.dark,
          at: [0, middle, sum<string>(spout, near)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        },
      ),
      wandMount: rodPiece(wand, size.wandDiameter, {
        ...steel(colors.dark),
        at: [pivot[0], difference<string>(under, wand), spout],
      }),
      wandBall: ballPiece(scaled<string>(build.wandBall, wand), { ...steel(colors.dark), at: pivot }),
      wand: {
        ...steel(colors.bright),
        kgPerM3: HOLLOW.wand,
        on: "steamWand",
        at: pivot,
        shape: {
          type: "path",
          radius: wand,
          round: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: scaled<string>(-0.5, wandLength), z: 0 },
            { x: 0, y: scaled<string>(-1, wandLength), z: scaled<string>(build.wandBend, wandLength) },
          ],
        },
        volume: product<string>(
          MEASURE.times(
            Math.PI,
            MEASURE.plus(0.5, { function: "sqrt", of: 0.25 + build.wandBend * build.wandBend }),
          ),
          wand,
          wand,
          wandLength,
        ),
      },
      brewButton: rodPiece(button, stand, {
        matter: "plastic",
        color: colors.button,
        on: "brewButton",
        at: [0, panel, sum<string>(half, scaled<string>(0.5, stand))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        drawing: PROP_DRESSES.button,
      }),
      ...tamper?.pieces,
      ...coffee?.pieces,
    },
    moves: {
      portafilter: {
        type: "hinge",
        range: [0, build.portafilterTurn],
        at: [0, seat, spout],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
      steamWand: {
        type: "hinge",
        range: [0, build.wandSwing],
        at: pivot,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      brewButton: {
        type: "slide",
        range: [0, travel],
        at: [0, panel, sum<string>(half, stand)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
      ...(tamper !== undefined
        ? {
            tamperLift: {
              type: "slide",
              range: [0, size.tamperHeight],
              at: [0, height, 0],
            } as const,
          }
        : {}),
    },
    sites: {
      groupHead: {
        at: [0, seat, spout],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: group },
        matter: "steel",
      },
      portafilterGrip: bodyGrip(
        [0, middle, sum<string>(spout, scaled<string>(0.5, sum<string>(near, size.handleLength)))],
        "z+y",
        held,
        handle,
        { matter: "plastic", on: "portafilter" },
      ),
      cupTop: {
        at: [0, trayTop, trayAt],
        surface: { type: "rectangle", width: tray, depth: trayDepth },
        matter: "steel",
      },
      ...(tamper !== undefined ? { tamper: tamper.grip } : {}),
    },
    ...(coffee !== undefined || tamper !== undefined
      ? {
          rig: {
            ...(coffee !== undefined ? { channels: coffee.channels } : {}),
            // It lies on the machine by its weight alone.
            ...(tamper !== undefined
              ? { loose: [{ type: "joints", id: "tamperLoose", joints: ["tamperLift"] }] as const }
              : {}),
          },
        }
      : {}),
    ...(coffee !== undefined ? { outputs: coffee.outputs } : {}),
  });

  function handleAt([share, wide]: readonly [number, number]) {
    return { y: scaled<string>(share, held), radius: scaled<string>(wide, handle) };
  }
}
