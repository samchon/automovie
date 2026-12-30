import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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

type Dimension = MachineDimension | "lanes" | "trays";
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
  const bay = difference<Dimension>(width, sum<Dimension>(wall, controls));
  const start = sum<Dimension>(left, wall);
  const bayMiddle = scaled<Dimension>(0.5, difference<Dimension>(wall, controls));
  const pane = difference<Dimension>(width, sum<Dimension>(window.margin, controls));
  const paneMiddle = scaled<Dimension>(0.5, difference<Dimension>(window.margin, controls));
  const paneHeight = difference<Dimension>(
    height,
    sum<Dimension>(window.bottom, window.margin),
  );
  const paneUp = scaled<Dimension>(
    0.5,
    sum<Dimension>(height, difference<Dimension>(window.bottom, window.margin)),
  );
  const column = difference<Dimension>(right, scaled<Dimension>(0.5, controls));
  // Trays share the height from the window's lower edge to the roof.
  const levels = quantity<Dimension>("trays");
  const hasTrays = { operator: ">", left: levels, right: 0 } as const;
  const stack = difference<Dimension>(height, sum<Dimension>(window.bottom, wall));
  const tray = difference<Dimension>(shell, sum<Dimension>(wall, trays.chute));
  // One packet in each lane of a tray, whose colors go one on from lane to lane and
  // from tray to tray.
  const draw = drawMachine("vendingMachine", params, seed);
  const lanes = quantity<Dimension>("lanes");
  const hasPackets = scaled<Dimension>(hasTrays, { operator: ">", left: lanes, right: 0 });
  const pitch = { operator: "/", left: bay, right: lanes } as const;
  const row = {
    at: { part: null, offset: { y: window.bottom } },
    course: { type: "line", along: "y", align: "min" },
    count: levels,
    spacing: { operator: "/", left: stack, right: levels },
    first: 1,
  } as const;
  const board = {
    width: scaled<Dimension>(keypad.columns, keypad.pitch),
    height: scaled<Dimension>(keypad.rows, keypad.pitch),
  } as const;
  const lintel = sum<Dimension>(bin.bottom, bin.height);
  const leaf = difference<Dimension>(pane, scaled<Dimension>(2, flap.gap));
  const out = { x: 0, y: 0, z: 1 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vendingMachine",
    name: params.model ? `vending machine ${params.model}` : "vending machine",
    draw: {
      ...draw,
      units: { ...draw.units, lanes: "", trays: "" },
      fixed: { ...draw.fixed, lanes: goods.columns, trays: trays.count },
      limits: {
        ...draw.limits,
        lanes: countLimit(0, "A tray can be sold out.", MOST_COPIES),
        trays: countLimit(0, "A machine can stand without its trays.", MOST_COPIES),
      },
    },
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
          width: difference(width, scaled<Dimension>(2, wall)),
          height: wall,
          depth: shell,
        },
        color: colors.cabinet,
      },
      {
        id: "roof",
        shape: {
          type: "box",
          width: difference(width, scaled<Dimension>(2, wall)),
          height: wall,
          depth: shell,
        },
        color: colors.cabinet,
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: difference(width, scaled<Dimension>(2, wall)),
          height: difference(height, scaled<Dimension>(2, wall)),
          depth: wall,
        },
        color: colors.cabinet,
      },
      {
        id: "partition",
        shape: {
          type: "box",
          width: wall,
          height: difference(height, scaled<Dimension>(2, wall)),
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
              y: sum<Dimension>(bin.bottom, scaled<Dimension>(0.5, bin.height)),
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
          depth: difference<Dimension>(door, display.recess),
        },
        color: colors.display,
      },
      {
        id: "tray",
        enabled: hasTrays,
        shape: {
          type: "box",
          width: bay,
          height: trays.thickness,
          depth: tray,
        },
        color: colors.tray,
      },
      {
        id: "packet",
        enabled: hasPackets,
        shape: {
          type: "box",
          width: goods.width,
          height: goods.height,
          depth: goods.depth,
        },
        color: packetColors[0],
        density: goods.density,
      },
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
          height: difference<Dimension>(window.bottom, bin.bottom),
          depth: wall,
        },
        color: colors.trim,
      },
      {
        id: "flap",
        shape: {
          type: "box",
          width: leaf,
          height: difference<Dimension>(bin.height, flap.gap),
          depth: flap.thickness,
        },
        color: colors.trim,
      },
    ]),
    groups: [keyGrid<Dimension>(
      { ...keypad, size: keypad.cap, color: colors.key, density },
      { part: null, offset: { x: column, y: keypad.y, z: front } },
      {
        holes: {
          "cabinet-front": [
            rectangleOutline<Dimension>(board.width, board.height, { x: column, y: keypad.y }),
          ],
        },
        parts: [{
          id: "keypad",
          shape: { type: "box", ...board, depth: difference<Dimension>(door, keypad.depth) },
          color: colors.trim,
          density,
        }],
        connections: [placeAt<Dimension>("keypad", { x: column, y: keypad.y, z: inside }, { z: "min" })],
      },
    )],
    repeats: [
      {
        enabled: hasTrays,
        ...row,
        parts: ["tray"],
        sites: touching([
          { id: "tray", outline: "face", at: { part: "tray", align: { y: "max" } } },
        ]),
      },
      {
        ...row,
        enabled: hasPackets,
        parts: ["packet"],
        cross: { along: "x", count: lanes, spacing: pitch, first: 1 },
        colors: {
          packet: [...packetColors.slice(2), ...packetColors.slice(0, 2)],
        },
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
      {
        enabled: hasTrays,
        ...placeAt<Dimension>(
          "tray",
          { x: bayMiddle, z: sum(back, wall) },
          { y: "min", z: "min" },
        ),
      },
      {
        enabled: hasPackets,
        ...placeAt<Dimension>(
          "packet",
          {
            x: sum<Dimension>(start, scaled<Dimension>(0.5, pitch)),
            y: trays.thickness,
            z: difference(inside, trays.chute),
          },
          { y: "min", z: "max" },
        ),
      },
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
        height: difference<Dimension>(window.bottom, bin.bottom),
      },
      {
        id: "flapFace",
        at: { part: "flap", align: { z: "max" }, facing: { out } },
        width: leaf,
        depth: difference<Dimension>(bin.height, flap.gap),
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
