import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeVendingMachine } from "../../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { rectangleOutline } from "../../device-parts/rectangleOutline";
import { placedPort } from "../placedPort";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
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

type Dimension = Exclude<AutoMovieArchetypeVendingMachine.Dimension, "mass">;

const SLOTS = ["noteSlot", "cardReader", "coinSlot"] as const;

/**
 * Declare a snack machine about the origin: trays behind glass on the `-X` side over a bin with a
 * flap that swings in, and the controls on the `+X` side.
 */
export function declareVendingMachinePart(
  params: AutoMovieArchetypeVendingMachine.IPartParams = {},
): IAutoMoviePartAssembly {
  const { model, build: own, mass, drawings, ...stated } = params;
  const { wall, door, controls, window, trays, goods, bin, flap, keypad, display, slots } = {
    ...AutoMovieArchetypeVendingMachine.BUILD,
    ...own,
  };
  const levels = { name: "trays", value: trays.count, least: 0, reason: "A machine can stand without its trays." };
  const lanes = { name: "lanes", value: goods.columns, least: 0, reason: "A tray can be sold out." };
  const { width, height, depth } = sized<Dimension>(
    {
      ...middled<AutoMovieArchetypeVendingMachine.Dimension>(AutoMovieArchetypeVendingMachine.BANDS),
      ...AutoMovieArchetypeVendingMachine.MODELS[model ?? "Merchant 4"],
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
  const bay: PartMeasure = minus(width, plus(wall, controls));
  const pane: PartMeasure = minus(width, plus(window.margin, controls));
  const paneAt: PartMeasure = times(0.5, minus(window.margin, controls));
  const bayAt: PartMeasure = times(0.5, minus(wall, controls));
  const column: PartMeasure = minus(x, times(0.5, controls));
  const lintel = plus(bin.bottom, bin.height);
  const paneTop: PartMeasure = minus(height, window.margin);
  const steel = (low: PartPoint, high: PartPoint, kg: number): IPartSolid =>
    blockSolid("steel", low, high, heft(kg));

  const places: Record<string, IPartContact> = {};
  const run = minus(depth, plus(door, wall, trays.chute));
  const lip = minus(inside, trays.chute);
  const low = plus(window.bottom, times(
    { operator: "/", left: minus({ dimension: "{level}" }, 1), right: trays.count },
    minus(height, window.bottom, wall),
  ));
  const top = plus(low, trays.thickness);
  const packetKey = "tray{level}lane{lane}";
  const packetMount = `solid-packets-${packetKey}`;
  const packet: PartPoint = [
    plus(start, times({ operator: "/", left: minus({ dimension: "{lane}" }, 0.5), right: goods.columns }, bay)),
    plus(top, times(0.5, goods.height)),
    minus(lip, times(0.5, goods.depth)),
  ];
  for (const slot of SLOTS)
    places[slot] = pointContact([column, slots[slot].y, front], facing("+z"));

  const board = { width: times(keypad.columns, keypad.pitch), height: times(keypad.rows, keypad.pitch) };
  // The compiler cuts each opening in the same panel, independent of the order of the slots.
  const columnPanel = (keyed: boolean): IPartSolid => {
    const openings = [
      display,
      ...SLOTS.map((slot) => slots[slot]),
      ...(keyed ? [{ ...board, y: keypad.y }] : []),
    ];
    return {
      material: "steel",
      at: [column, 0, minus(front, times(0.5, door))],
      shape: {
        type: "extrusion",
        depth: door,
        outer: rectangleOutline<string>(controls, height, { x: 0, y: times(0.5, height) }),
        holes: openings.map(({ width, height, y }) =>
          rectangleOutline<string>(width, height, { x: 0, y }),
        ),
      },
      // One bottom rail and two stiles and a head per opening share the cabinet allocation.
      ...heft(times(1.5, plus(1, times(3, openings.length)))),
    };
  };
  /** What stands behind an opening of the front and ends a little within it. */
  const backed = (
    material: IPartSolid["material"],
    y: number,
    size: Readonly<{ width: PartMeasure; height: PartMeasure }>,
    thick: PartMeasure,
  ): IPartSolid =>
    boxSolid(
      material,
      [size.width, size.height, thick],
      [column, y, plus(inside, times(0.5, thick))],
      heft(0.3),
    );
  const panel = (keyed: boolean) => memberGroup({
    members: { body: {
      solids: {
        column: columnPanel(keyed),
        ...(keyed ? { keypad: backed("abs", keypad.y, board, minus(door, keypad.depth)) } : {}),
      },
    } },
  });
  const leaf: PartMeasure = minus(pane, times(2, flap.gap));
  const drop = minus(bin.height, flap.gap);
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
              { y: plus(bin.bottom, times(0.5, bin.height)), height: bin.height },
              {
                y: times(0.5, plus(window.bottom, paneTop)),
                height: minus(paneTop, window.bottom),
              },
            ],
            heft(6),
          ),
          window: blockSolid(
            "glass",
            [rim, window.bottom, inside],
            [split, paneTop, plus(inside, window.glass)],
            heft(12),
          ),
          packets: boxSolid("cardboard", [goods.width, goods.height, goods.depth], [0, 0, 0], {
            ...heft(0.07), copies: {},
          }),
          display: backed("glass", display.y, display, minus(door, display.recess)),
          binFloor: steel(
            [start, minus(bin.bottom, wall), minus(inside, bin.depth)],
            [split, bin.bottom, inside],
            2,
          ),
          binBack: steel(
            [start, bin.bottom, minus(inside, plus(bin.depth, wall))],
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
              [bayAt, bin.bottom, minus(inside, times(0.5, bin.depth))],
              facing("+y"),
            ),
            height: minus(window.bottom, bin.bottom),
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
            [paneAt, minus(lintel, times(0.5, drop)), minus(front, times(0.5, flap.thickness))],
            heft(1),
          ),
        },
        sites: {
          flapFace: padContact([leaf, drop], [paneAt, minus(lintel, times(0.5, drop)), front], facing("+z")),
        },
      },
    },
    groups: [
      keyField({ ...keypad, size: keypad.cap }, [column, keypad.y, minus(front, keypad.depth)], {
        fitted: panel(true), empty: panel(false),
      }),
      {
        count: levels, index: "level", first: 1,
        empty: { groups: [{ count: lanes, index: "lane" }] },
        each: {
          ...memberGroup({ members: { body: {
            solids: { "tray{level}": steel([start, low, plus(back, wall)], [split, top, lip], 6) },
            sites: {
              "tray{level}": padContact(
                [bay, run], [bayAt, top, minus(lip, times(0.5, run))], facing("+y"),
              ),
            },
          } } }),
          groups: [{
            count: lanes, index: "lane", first: 1,
            each: {
              copies: { "body-packets": [{ key: packetKey }] },
              childPorts: { body: { [packetMount]: placedPort({ at: packet }) } },
              joins: {
                [`body-packets-${packetKey}`]: AutoMovieArchetypePart.fixed(
                  AutoMovieArchetypePart.ref("body", packetMount), AutoMovieArchetypePart.ref("body-packets", "origin", packetKey),
                ),
              },
            },
          }],
        },
      },
    ],
    totalKg: mass ?? AutoMovieArchetypeVendingMachine.REFERENCE.mass,
    drawings,
  });
}
