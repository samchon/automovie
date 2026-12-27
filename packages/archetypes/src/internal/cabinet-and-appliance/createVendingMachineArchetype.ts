import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { keyGrid } from "../device-parts/keyGrid";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { MachineDimension } from "./MachineDimension";
import { PACKET_COLORS } from "./PACKET_COLORS";
import { VENDING_MACHINE_BUILD } from "./VENDING_MACHINE_BUILD";
import { VENDING_MACHINE_COLORS } from "./VENDING_MACHINE_COLORS";
import { declareServiceSides } from "./declareServiceSides";
import { drawMachine } from "./drawMachine";
import { ofDensity } from "./ofDensity";

type Dimension = MachineDimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const SLOTS = ["noteSlot", "cardReader", "coinSlot"] as const;

/**
 * A snack vending machine: trays of packets behind a window, the controls beside
 * it, and a bin under the trays behind a flap that swings in.
 *
 * Trays end short of the door, so that what is pushed off one falls into the
 * bin. The window and the bin lie on the `-X` side and the controls on the `+X`
 * side, at the right hand of a person facing the machine.
 */
export function createVendingMachineArchetype(
  params: AutoMovieArchetypeVendingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVendingMachine.Affordance,
  Dimension
> {
  const {
    density,
    wall,
    door,
    controls,
    window,
    trays,
    goods,
    bin,
    flap,
    keypad,
    display,
    ...build
  } = { ...VENDING_MACHINE_BUILD, ...params.build };
  const colors = { ...VENDING_MACHINE_COLORS, ...params.colors };
  const { packetColors = PACKET_COLORS } = params;
  const slots = SLOTS.map((id) => ({ id, ...build.slots[id] }));
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const left = scaled<Dimension>(-0.5, width);
  const right = scaled<Dimension>(0.5, width);
  const back = scaled<Dimension>(-0.5, depth);
  const front = scaled<Dimension>(0.5, depth);
  // Behind the door.
  const shell = difference<Dimension>(depth, door);
  const inside = difference<Dimension>(front, door);
  // The room with the trays, from the -X wall to the controls.
  const bay = difference<Dimension>(width, wall + controls);
  const start = sum<Dimension>(left, wall);
  const bayMiddle = scaled<Dimension>(0.5, wall - controls);
  const pane = difference<Dimension>(width, window.margin + controls);
  const paneMiddle = scaled<Dimension>(0.5, window.margin - controls);
  const paneHeight = difference<Dimension>(
    height,
    window.bottom + window.margin,
  );
  const paneUp = scaled<Dimension>(
    0.5,
    sum<Dimension>(height, window.bottom - window.margin),
  );
  const column = difference<Dimension>(right, controls / 2);
  // Trays share the height from the window's lower edge to the roof.
  const stack = difference<Dimension>(height, window.bottom + wall);
  const tray = difference<Dimension>(shell, wall + trays.chute);
  // One packet in each lane of a tray, whose colors go one on from lane to lane and
  // from tray to tray.
  const packets = Array.from({ length: goods.columns }, (_, lane) => ({
    id: `packet-${lane + 1}`,
    x: sum<Dimension>(start, scaled((lane + 0.5) / goods.columns, bay)),
    colors: packetColors.map(
      (__, index) => packetColors[(index + lane + 2) % packetColors.length]!,
    ),
  }));
  const board = {
    width: keypad.columns * keypad.pitch,
    height: keypad.rows * keypad.pitch,
  } as const;
  const lintel: number = bin.bottom + bin.height;
  const leaf = difference<Dimension>(pane, 2 * flap.gap);
  const out = { x: 0, y: 0, z: 1 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vendingMachine",
    name: params.model ? `vending machine ${params.model}` : "vending machine",
    draw: drawMachine("vendingMachine", params, seed),
    parts: ofDensity<Dimension>(density, [
      {
        id: "side-left",
        shape: { type: "box", width: wall, height, depth: shell },
        color: colors.cabinet,
      },
      {
        id: "side-right",
        shape: { type: "box", width: wall, height, depth: shell },
        color: colors.cabinet,
      },
      {
        id: "floor",
        shape: {
          type: "box",
          width: difference(width, 2 * wall),
          height: wall,
          depth: shell,
        },
        color: colors.cabinet,
      },
      {
        id: "roof",
        shape: {
          type: "box",
          width: difference(width, 2 * wall),
          height: wall,
          depth: shell,
        },
        color: colors.cabinet,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: difference(width, 2 * wall),
          height: difference(height, 2 * wall),
          depth: wall,
        },
        color: colors.cabinet,
      },
      {
        id: "partition",
        shape: {
          type: "box",
          width: wall,
          height: difference(height, 2 * wall),
          depth: difference(shell, wall),
        },
        color: colors.trim,
      },
      {
        id: "cabinet-front",
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(width, height, {
            x: 0,
            y: scaled(0.5, height),
          }),
          holes: [
            rectangleOutline<Dimension>(pane, paneHeight, {
              x: paneMiddle,
              y: paneUp,
            }),
            rectangleOutline<Dimension>(pane, bin.height, {
              x: paneMiddle,
              y: bin.bottom + bin.height / 2,
            }),
            rectangleOutline<Dimension>(board.width, board.height, {
              x: column,
              y: keypad.y,
            }),
            ...[display, ...slots].map((hole) =>
              rectangleOutline<Dimension>(hole.width, hole.height, {
                x: column,
                y: hole.y,
              }),
            ),
          ],
          depth: door,
        },
        color: colors.cabinet,
      },
      {
        id: "window",
        shape: {
          type: "box",
          width: pane,
          height: paneHeight,
          depth: window.glass,
        },
        color: colors.glass,
        opacity: 0.2,
      },
      {
        id: "display",
        shape: {
          type: "box",
          width: display.width,
          height: display.height,
          depth: door - display.recess,
        },
        color: colors.display,
      },
      {
        id: "keypad",
        shape: { type: "box", ...board, depth: door - keypad.depth },
        color: colors.trim,
      },
      {
        id: "key",
        shape: {
          type: "box",
          width: keypad.cap,
          height: keypad.cap,
          depth: keypad.depth,
        },
        color: colors.key,
      },
      {
        id: "tray",
        shape: {
          type: "box",
          width: bay,
          height: trays.thickness,
          depth: tray,
        },
        color: colors.tray,
      },
      ...packets.map(
        ({ id }): Node<IAutoMovieModelElement> => ({
          id,
          shape: {
            type: "box",
            width: goods.width,
            height: goods.height,
            depth: goods.depth,
          },
          color: packetColors[0],
          density: goods.density,
        }),
      ),
      {
        id: "bin-floor",
        shape: { type: "box", width: bay, height: wall, depth: bin.depth },
        color: colors.trim,
      },
      {
        id: "bin-back",
        shape: {
          type: "box",
          width: bay,
          height: window.bottom - bin.bottom,
          depth: wall,
        },
        color: colors.trim,
      },
      {
        id: "flap",
        shape: {
          type: "box",
          width: leaf,
          height: bin.height - flap.gap,
          depth: flap.thickness,
        },
        color: colors.trim,
      },
    ]),
    repeats: [
      {
        ...keyGrid<Dimension>(keypad.columns, keypad.rows, keypad.pitch, {
          part: null,
          offset: { x: column, y: keypad.y, z: front },
        }),
        joints: [
          {
            id: "key",
            kind: "slider",
            axis: PRESSED,
            label: "button",
            at: { part: "key", align: { z: "max" }, facing: { out } },
            travel: keypad.travel,
            carries: ["key"],
            rides: null,
          },
        ],
      },
      {
        parts: ["tray", ...packets.map(({ id }) => id)],
        at: { part: null, offset: { y: window.bottom } },
        course: { type: "line", along: "y", align: "min" },
        count: trays.count,
        spacing: scaled(1 / trays.count, stack),
        first: 1,
        colors: Object.fromEntries(packets.map((packet) => [packet.id, packet.colors])),
        sites: touching([
          { id: "tray", outline: "face", at: { part: "tray", align: { y: "max" } } },
        ]),
      },
    ],
    connections: [
      placeAt<Dimension>(
        "side-left",
        { x: left, z: back },
        { x: "min", y: "min", z: "min" },
      ),
      placeAt<Dimension>(
        "side-right",
        { x: right, z: back },
        { x: "max", y: "min", z: "min" },
      ),
      placeAt<Dimension>("floor", { z: back }, { y: "min", z: "min" }),
      placeAt<Dimension>(
        "roof",
        { y: height, z: back },
        { y: "max", z: "min" },
      ),
      placeAt<Dimension>(
        "back",
        { y: wall, z: back },
        { y: "min", z: "min" },
      ),
      placeAt<Dimension>(
        "partition",
        { x: difference(right, controls), y: wall, z: inside },
        { x: "min", y: "min", z: "max" },
      ),
      placeAt<Dimension>("cabinet-front", { z: front }, { z: "max" }),
      placeAt<Dimension>(
        "window",
        { x: paneMiddle, y: paneUp, z: inside },
        { z: "min" },
      ),
      placeAt<Dimension>(
        "display",
        { x: column, y: display.y, z: inside },
        { z: "min" },
      ),
      placeAt<Dimension>(
        "keypad",
        { x: column, y: keypad.y, z: inside },
        { z: "min" },
      ),
      placeAt<Dimension>("key", {}, { z: "max" }),
      placeAt<Dimension>(
        "tray",
        { x: bayMiddle, z: sum(back, wall) },
        { y: "min", z: "min" },
      ),
      ...packets.map(({ id, x }) =>
        placeAt<Dimension>(
          id,
          { x, y: trays.thickness, z: difference(inside, trays.chute) },
          { y: "min", z: "max" },
        ),
      ),
      placeAt<Dimension>(
        "bin-floor",
        { x: bayMiddle, y: bin.bottom, z: inside },
        { y: "max", z: "max" },
      ),
      placeAt<Dimension>(
        "bin-back",
        { x: bayMiddle, y: bin.bottom, z: difference(inside, bin.depth) },
        { y: "min", z: "max" },
      ),
      placeAt<Dimension>(
        "flap",
        { x: paneMiddle, y: lintel, z: front },
        { y: "max", z: "max" },
      ),
    ],
    joints: [
      {
        id: "flap",
        kind: "hinge",
        // Its upper inner edge: the outer one then swings down, off the lintel.
        at: {
          part: "flap",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: flap.swing,
        carries: ["flap"],
        rides: null,
      },
    ],
    sites: touching([
      ...declareServiceSides(),
      {
        id: "face",
        at: { part: "display", align: { z: "max" }, facing: { out } },
        width: display.width,
        depth: display.height,
      },
      ...slots.map(
        ({
          id,
          y,
        }): Node<
          IAutoMovieModelSite<AutoMovieArchetypeVendingMachine.Affordance>
        > => ({
          id,
          at: { part: null, offset: { x: column, y, z: front }, facing: { out } },
        }),
      ),
      {
        id: "bin",
        at: { part: "bin-floor", align: { y: "max" } },
        width: bay,
        depth: bin.depth,
        height: window.bottom - bin.bottom,
      },
      {
        id: "flapFace",
        at: { part: "flap", align: { z: "max" }, facing: { out } },
        width: leaf,
        depth: bin.height - flap.gap,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
