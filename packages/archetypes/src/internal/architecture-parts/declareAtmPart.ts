import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeAtm as Atm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { MEASURE as M } from "../authored-measures/MEASURE";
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

type Dimension = Atm.Dimension | "cardReaderX" | "cashX" | "receiptX";
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
  cardReaderX: "m",
  cashX: "m",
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
  const across = (column: number): number => column * keypad.pitch;
  const columns: readonly number[] = keys.map(({ column }) => column);
  const rows: readonly number[] = keys.map(({ row }) => row);
  const [left, right] = [Math.min(...columns), Math.max(...columns)];
  const [far, near] = [Math.min(...rows), Math.max(...rows)];
  const rim: number = keypad.cap + 2 * keypad.margin;
  const slotXLaw = (id: (typeof SLOTS)[number]) => {
    const { side, fromKey, y } = build.slots[id];
    const dy: number = y - keypad.height;
    return {
      operator: "*" as const,
      left: side,
      right: { function: "sqrt" as const, of: fromKey * fromKey - dy * dy },
    };
  };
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
    sized<Dimension>({ mass: 325 }, stated),
    ({ width, height, depth, mass, cardReaderX, cashX, receiptX }) => {
      const halfWidth: Measure = M.times(0.5, width);
      const halfHeight: Measure = M.times(0.5, height);
      const halfDepth: Measure = M.times(0.5, depth);
      const fromEdge = (back: number): Measure => M.plus(halfDepth, shelf.out - back);
      const keyZ = (row: number): Measure => fromEdge(keypad.depth - row * keypad.pitch);
      const slotX: Readonly<Record<(typeof SLOTS)[number], Measure>> = {
        cardReader: cardReaderX,
        cash: cashX,
        receipt: receiptX,
      };
      const screenDepth: number = pocket + shelf.out - screen.depth;
      const screenFrontZ: Measure = fromEdge(screen.depth);
      const keypadHeight: number = keypad.height - keypad.proud - shelf.top;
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
          at: [0, 0, M.less(halfDepth, 0.5 * pocket)],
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
          at: [0, screen.y, M.less(screenFrontZ, 0.5 * screenDepth)],
          material: "glass",
          color: colors.screen,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "screen"),
        },
        shelf: {
          shape: { type: "box", width, height: shelf.thickness, depth: shelf.out },
          at: [0, shelf.top - 0.5 * shelf.thickness, M.plus(halfDepth, 0.5 * shelf.out)],
          material: "composite",
          color: colors.fitting,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "shelf"),
        },
        keypad: {
          shape: {
            type: "box",
            width: across(right - left) + rim,
            height: keypadHeight,
            depth: across(near - far) + rim,
          },
          at: [
            across(0.5 * (left + right)),
            shelf.top + 0.5 * keypadHeight,
            keyZ(0.5 * (far + near)),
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
        const bezelDepth: number = shelf.out - slot.depth;
        const bezelFrontZ: Measure = fromEdge(slot.depth);
        bodySolids[`${id}-bezel`] = {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(slot.width + 2 * bezel, slot.height + 2 * bezel),
            holes: [rectangleOutline<string>(slot.width, slot.height)],
            depth: bezelDepth,
          },
          at: [slotX[id], slot.y, M.less(bezelFrontZ, 0.5 * bezelDepth)],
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
        const x: number = across(column);
        const z: Measure = keyZ(row);
        bodies[id] = {
          solids: {
            cap: {
              shape: { type: "box", width: keypad.cap, height: keypad.proud, depth: keypad.cap },
              at: [x, keypad.height - 0.5 * keypad.proud, z],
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
