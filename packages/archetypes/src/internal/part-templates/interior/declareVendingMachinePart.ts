import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeVendingMachine as VendingMachine } from "../../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { builtCount } from "../../authored-measures/builtCount";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { catalogued } from "../mechanism/catalogued";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { keyField } from "./keyField";
import { piercedBoard } from "./piercedBoard";
import { serviceSides } from "./serviceSides";

type Dimension = Exclude<VendingMachine.Dimension, "mass">;

const SLOTS = ["noteSlot", "cardReader", "coinSlot"] as const;

/**
 * Declare a snack machine about the origin: trays behind glass on the `-X` side over a bin with a
 * flap that swings in, and the controls on the `+X` side.
 */
export function declareVendingMachinePart(
  params: VendingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const { model, build: own, mass, drawings, ...stated } = params;
  const { wall, door, controls, window, trays, goods, bin, flap, keypad, display, slots } = {
    ...VendingMachine.BUILD,
    ...own,
  };
  const levels: number = builtCount(trays.count, 0);
  const lanes: number = builtCount(goods.columns, 0);
  const columns: number = builtCount(keypad.columns, 1);
  const rows: number = builtCount(keypad.rows, 1);
  const keyed: boolean = columns > 0 && rows > 0;
  const { width, height, depth } = sized<Dimension>(
    {
      ...middled<VendingMachine.Dimension>(VendingMachine.BANDS),
      ...catalogued<Readonly<Partial<Record<Dimension, number>>>>(VendingMachine.MODELS, model),
    },
    stated,
  );
  const x: PartMeasure = times(0.5, width);
  const front: PartMeasure = times(0.5, depth);
  const back: PartMeasure = times(-0.5, depth);
  const inside: PartMeasure = minus(front, door);
  // From the `-X` wall over the trays, or over their glass, to the partition by the controls.
  const start: PartMeasure = minus(wall, x);
  const split: PartMeasure = minus(x, controls);
  const rim: PartMeasure = minus(window.margin, x);
  const bay: PartMeasure = minus(width, wall + controls);
  const pane: PartMeasure = minus(width, window.margin + controls);
  const paneAt: PartMeasure = 0.5 * (window.margin - controls);
  const bayAt: PartMeasure = 0.5 * (wall - controls);
  const column: PartMeasure = minus(x, 0.5 * controls);
  const lintel: number = bin.bottom + bin.height;
  const paneTop: PartMeasure = minus(height, window.margin);
  const steel = (low: PartPoint, high: PartPoint, kg: number): IPartSolid =>
    blockSolid("steel", low, high, heft(kg));

  const shelves: Record<string, IPartSolid> = {};
  const packets: Record<string, PartPoint> = {};
  const places: Record<string, IPartContact> = {};
  const run: PartMeasure = minus(depth, door + wall + trays.chute);
  const lip: PartMeasure = minus(inside, trays.chute);
  for (let tray = 0; tray < levels; ++tray) {
    const low: PartMeasure = plus(
      window.bottom,
      times(tray / levels, minus(height, window.bottom + wall)),
    );
    const top: PartMeasure = plus(low, trays.thickness);
    shelves[`tray${tray + 1}`] = steel([start, low, plus(back, wall)], [split, top, lip], 6);
    places[`tray${tray + 1}`] = padContact(
      [bay, run],
      [bayAt, top, minus(lip, times(0.5, run))],
      facing("+y"),
    );
    for (let lane = 0; lane < lanes; ++lane)
      packets[`tray${tray + 1}lane${lane + 1}`] = [
        plus(start, times((lane + 0.5) / lanes, bay)),
        plus(top, 0.5 * goods.height),
        minus(lip, 0.5 * goods.depth),
      ];
  }
  for (const slot of SLOTS)
    places[slot] = pointContact([column, slots[slot].y, front], facing("+z"));

  const board = { width: columns * keypad.pitch, height: rows * keypad.pitch };
  const openings = [
    ...(keyed ? [{ ...board, y: keypad.y }] : []),
    display,
    ...SLOTS.map((slot) => slots[slot]),
  ]
    .sort((a, b) => a.y - b.y)
    .map(({ y, height, width }) => ({ y, height, across: { x: column, width } }));
  /** What stands behind an opening of the front and ends a little within it. */
  const backed = (
    material: IPartSolid["material"],
    y: number,
    size: Readonly<{ width: number; height: number }>,
    thick: number,
  ): IPartSolid =>
    boxSolid(
      material,
      [size.width, size.height, thick],
      [column, y, plus(inside, 0.5 * thick)],
      heft(0.3),
    );
  const leaf: PartMeasure = minus(pane, 2 * flap.gap);
  const drop: number = bin.height - flap.gap;
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...caseSolids(
            "steel",
            [times(-1, x), 0, back],
            [x, height, inside],
            wall,
            ["left", "right", "back", "bottom", "roof"],
            heft(30),
          ),
          partition: steel(
            [split, wall, plus(back, wall)],
            [plus(split, wall), minus(height, wall), inside],
            15,
          ),
          stile: steel([times(-1, x), 0, inside], [rim, height, front], 4),
          ...piercedBoard(
            "steel",
            "front",
            [rim, 0, inside],
            [split, height, front],
            [
              { y: bin.bottom + 0.5 * bin.height, height: bin.height },
              {
                y: times(0.5, plus(window.bottom, paneTop)),
                height: minus(paneTop, window.bottom),
              },
            ],
            heft(6),
          ),
          ...piercedBoard(
            "steel",
            "column",
            [split, 0, inside],
            [x, height, front],
            openings,
            heft(1.5),
          ),
          window: blockSolid(
            "glass",
            [rim, window.bottom, inside],
            [split, paneTop, plus(inside, window.glass)],
            heft(12),
          ),
          display: backed("glass", display.y, display, door - display.recess),
          ...(keyed ? { keypad: backed("abs", keypad.y, board, door - keypad.depth) } : {}),
          ...shelves,
          ...(levels === 0 || lanes === 0
            ? {}
            : {
                packets: boxSolid(
                  "cardboard",
                  [goods.width, goods.height, goods.depth],
                  [0, 0, 0],
                  { copies: packets, ...heft(0.07) },
                ),
              }),
          binFloor: steel(
            [start, bin.bottom - wall, minus(inside, bin.depth)],
            [split, bin.bottom, inside],
            2,
          ),
          binBack: steel(
            [start, bin.bottom, minus(inside, bin.depth + wall)],
            [split, window.bottom, minus(inside, bin.depth)],
            2,
          ),
        },
        sites: {
          ...serviceSides(width, height, depth),
          face: padContact(
            [display.width, display.height],
            [column, display.y, minus(front, display.recess)],
            facing("+z"),
          ),
          bin: {
            ...padContact(
              [bay, bin.depth],
              [bayAt, bin.bottom, minus(inside, 0.5 * bin.depth)],
              facing("+y"),
            ),
            height: window.bottom - bin.bottom,
          },
          ...places,
        },
      },
      flap: {
        // It hangs by its upper inner edge, so that its outer one swings clear of the lintel.
        joint: {
          type: "hinge",
          at: [paneAt, lintel, minus(front, flap.thickness)],
          turn: facing("+x", "-y"),
          range: [0, flap.swing],
        },
        solids: {
          leaf: boxSolid(
            "abs",
            [leaf, drop, flap.thickness],
            [paneAt, lintel - 0.5 * drop, minus(front, 0.5 * flap.thickness)],
            heft(1),
          ),
        },
        sites: {
          flapFace: padContact([leaf, drop], [paneAt, lintel - 0.5 * drop, front], facing("+z")),
        },
      },
      ...keyField({ ...keypad, columns, rows, size: keypad.cap }, [
        column,
        keypad.y,
        minus(front, keypad.depth),
      ]),
    },
    totalKg: mass ?? VendingMachine.REFERENCE.mass,
    drawings,
    counts: {
      trays: { count: trays.count, least: 0, reason: "A machine can stand without its trays." },
      lanes: { count: goods.columns, least: 0, reason: "A tray can be sold out." },
      keypadColumns: { count: keypad.columns, least: 1, reason: "A keypad has a key." },
      keypadRows: { count: keypad.rows, least: 1, reason: "A keypad has a key." },
    },
  });
}
