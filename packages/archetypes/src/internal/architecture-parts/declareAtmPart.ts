import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeAtm as Atm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { declaredSpan } from "../authored-measures/declaredSpan";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ATM_BUILD } from "../cabinet-and-appliance/ATM_BUILD";
import { ATM_COLORS } from "../cabinet-and-appliance/ATM_COLORS";
import { SERVICE_CABINET_BANDS } from "../cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { dressOf } from "../sport-parts/dressOf";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Slot = (typeof SLOTS)[number];
type Dimension = Atm.Dimension | `${Slot}${"X" | "Distance" | "Rise"}`;
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
  cardReaderDistance: "m",
  cardReaderRise: "m",
  cardReaderX: "m",
  cashDistance: "m",
  cashRise: "m",
  cashX: "m",
  receiptDistance: "m",
  receiptRise: "m",
  receiptX: "m",
};

const SLOTS = ["cardReader", "cash", "receipt"] as const;

/** Declare a freestanding cash machine with keypad, slots and recessed screen as a reusable part. */
export function declareAtmPart(
  params: Atm.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    sizes = "published",
    build: buildOverrides,
    colors: chosen,
    ...stated
  } = params;
  const build = { ...ATM_BUILD, ...buildOverrides };
  const { pocket, bezel, shelf, keypad, screen } = build;
  const colors: Readonly<Record<string, string>> = { ...ATM_COLORS, ...chosen };
  const { keys } = keypad;
  const across = (column: Measure) => M.times(column, keypad.pitch);
  const columns: readonly number[] = keys.map(({ column }) => column);
  const rows: readonly number[] = keys.map(({ row }) => row);
  const horizontal = declaredSpan(columns);
  const vertical = declaredSpan(rows);
  const rim = M.plus(keypad.cap, M.times(2, keypad.margin));
  const slotXLaw = (id: Slot) => ({
    type: "offset",
    distance: `${id}Distance`,
    perpendicular: `${id}Rise`,
    sense: build.slots[id].side === 1 ? "positive" : "negative",
  } as const);
  const measures: Partial<Record<Dimension, Measure>> = {};
  for (const id of SLOTS) {
    measures[`${id}Distance`] = build.slots[id].fromKey;
    measures[`${id}Rise`] = M.less(build.slots[id].y, keypad.height);
  }
  return declareDrawnPart<Dimension>(
    {
      family: "atm",
      units: UNITS,
      bands: sizes === "published" ? SERVICE_CABINET_BANDS.atm : {},
      limits: {
        width: authoredLimit("m", "The ATM cabinet has a width."),
        height: authoredLimit("m", "The ATM cabinet has a height."),
        depth: authoredLimit("m", "The ATM cabinet has a depth."),
        mass: authoredLimit("kg", "Weigh the ATM cabinet in kilograms."),
      },
      laws: {
        cardReaderX: slotXLaw("cardReader"),
        cashX: slotXLaw("cash"),
        receiptX: slotXLaw("receipt"),
      },
    },
    sized<Dimension>({ mass: 325, ...measures }, stated),
    ({ width, height, depth, mass, cardReaderX, cashX, receiptX }) => {
      const halfWidth: Measure = M.times(0.5, width);
      const halfHeight: Measure = M.times(0.5, height);
      const halfDepth: Measure = M.times(0.5, depth);
      const fromEdge = (back: Measure): Measure => M.plus(halfDepth, M.less(shelf.out, back));
      const keyZ = (row: Measure): Measure => fromEdge(M.less(keypad.depth, across(row)));
      const slotX: Readonly<Record<Slot, Measure>> = {
        cardReader: cardReaderX,
        cash: cashX,
        receipt: receiptX,
      };
      const screenDepth = M.less(M.plus(pocket, shelf.out), screen.depth);
      const screenFrontZ: Measure = fromEdge(screen.depth);
      const keypadHeight = M.less(M.less(keypad.height, keypad.proud), shelf.top);
      const bodySolids: Record<string, IStandingBodies.Solid> = {
        cabinet: {
          shape: { type: "box", width, height, depth: M.less(depth, pocket) },
          at: [0, halfHeight, M.times(-0.5, pocket)],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "cabinet"),
        },
        "cabinet-front": {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(width, height, { x: 0, y: halfHeight }),
            holes: [
              rectangleOutline<string>(screen.width, screen.height, { x: 0, y: screen.y }),
              ...SLOTS.map((id) =>
                rectangleOutline<string>(build.slots[id].width, build.slots[id].height, {
                  x: slotX[id],
                  y: build.slots[id].y,
                }),
              ),
            ],
            depth: pocket,
          },
          at: [0, 0, M.less(halfDepth, M.times(0.5, pocket))],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
        },
        screen: {
          shape: {
            type: "box",
            width: screen.width,
            height: screen.height,
            depth: screenDepth,
          },
          at: [0, screen.y, M.less(screenFrontZ, M.times(0.5, screenDepth))],
          material: "glass",
          color: colors.screen,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "screen"),
        },
        shelf: {
          shape: { type: "box", width, height: shelf.thickness, depth: shelf.out },
          at: [0, M.less(shelf.top, M.times(0.5, shelf.thickness)), M.plus(halfDepth, M.times(0.5, shelf.out))],
          material: "composite",
          color: colors.fitting,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "shelf"),
        },
        keypad: {
          shape: {
            type: "box",
            width: M.plus(across(horizontal.length), rim),
            height: keypadHeight,
            depth: M.plus(across(vertical.length), rim),
          },
          at: [
            across(horizontal.middle),
            M.plus(shelf.top, M.times(0.5, keypadHeight)),
            keyZ(vertical.middle),
          ],
          material: "composite",
          color: colors.fitting,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "keypad"),
        },
      };
      const bodySites: Record<string, IStandingBodies.ISite> = {
        front: padSite([width, height], [0, halfHeight, halfDepth], facing("+z", "+x")),
        side: padSite([depth, height], [halfWidth, halfHeight, 0], facing("+x", "-z")),
        face: padSite([screen.width, screen.height], [0, screen.y, screenFrontZ], facing("+z", "+x")),
      };
      for (const id of SLOTS) {
        const slot = build.slots[id];
        const bezelDepth = M.less(shelf.out, slot.depth);
        const bezelFrontZ: Measure = fromEdge(slot.depth);
        bodySolids[`${id}-bezel`] = {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(M.plus(slot.width, M.times(2, bezel)), M.plus(slot.height, M.times(2, bezel))),
            holes: [rectangleOutline<string>(slot.width, slot.height)],
            depth: bezelDepth,
          },
          at: [slotX[id], slot.y, M.less(bezelFrontZ, M.times(0.5, bezelDepth))],
          material: "composite",
          color: colors.bezel,
          weight: { type: "allocated" },
        };
        bodySites[id] = pointSite([slotX[id], slot.y, bezelFrontZ], facing("+z"));
      }
      const bodies: Record<string, IStandingBodies.IBody> = {
        body: { solids: bodySolids, sites: bodySites },
      };
      const joints: Record<string, IStandingBodies.IJoint> = {};
      for (const { id, column, row, color = "key" } of keys) {
        const x = across(column);
        const z: Measure = keyZ(row);
        bodies[id] = {
          solids: {
            cap: {
              shape: { type: "box", width: keypad.cap, height: keypad.proud, depth: keypad.cap },
              at: [x, M.less(keypad.height, M.times(0.5, keypad.proud)), z],
              material: "composite",
              color: colors[color] ?? color,
              weight: { type: "allocated" },
              drawing: FIXTURE_DRESSES.keyUp,
            },
          },
          sites: {
            [`${id}Face`]: padSite([keypad.cap, keypad.cap], [x, keypad.height, z], facing("+y")),
          },
        };
        joints[id] = {
          type: "slide",
          parent: "body",
          child: id,
          at: [x, keypad.height, z],
          turn: facing("-y"),
          range: [0, keypad.travel],
        };
      }
      return declareStandingBodies({
        base: "body",
        bodies,
        joints,
        totalKg: mass,
      });
    },
  );
}
