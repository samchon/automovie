import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { declaredSpan } from "../authored-measures/declaredSpan";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { ATM_BUILD } from "./ATM_BUILD";
import { ATM_COLORS } from "./ATM_COLORS";
import type { MachineDimension } from "./MachineDimension";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { declareServiceSides } from "./declareServiceSides";
import { drawMachine } from "./drawMachine";
import { ofDensity } from "./ofDensity";

type Dimension = MachineDimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The slots in the order their parts are declared. */
const SLOTS = ["cardReader", "cash", "receipt"] as const;

/** A slot's corners, counterclockwise, and the way from each to its middle. */
const CORNERS = [
  { x: "min", y: "min", right: 1, up: 1 },
  { x: "max", y: "min", right: -1, up: 1 },
  { x: "max", y: "max", right: -1, up: -1 },
  { x: "min", y: "max", right: 1, up: -1 },
] as const;

/**
 * A cash machine with a shelf, a keypad on it, card, cash and receipt slots that
 * open into its front and a touchscreen set back in it.
 */
export function createAtmArchetype(
  params: AutoMovieArchetypeAtm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeAtm.Affordance, Dimension> {
  const {
    density,
    fittingDensity,
    pocket,
    bezel,
    shelf,
    keypad,
    screen,
    ...build
  } = {
    ...ATM_BUILD,
    ...params.build,
  };
  const colors: Readonly<Record<string, string>> = {
    ...ATM_COLORS,
    ...params.colors,
  };
  const { keys } = keypad;
  const slots = SLOTS.map((id) => ({ id, ...build.slots[id] }));
  const front = scaled<Dimension>(0.5, quantity("depth"));
  // A place `back` from the shelf's front edge, half the depth and the shelf out.
  const fromEdge = (back: Measure) => sum<Dimension>(front, difference<Dimension>(shelf.out, back));
  // Keys stand in columns and rows round the No. 5 key.
  const across = (column: Measure) => scaled<Dimension>(keypad.pitch, column);
  const key = (row: Measure) => fromEdge(difference<Dimension>(keypad.depth, across(row)));
  const columns: readonly number[] = keys.map(({ column }) => column);
  const rows: readonly number[] = keys.map(({ row }) => row);
  const horizontal = declaredSpan(columns);
  const vertical = declaredSpan(rows);
  const rim = sum<Dimension>(keypad.cap, scaled<Dimension>(2, keypad.margin));
  const cabinet = declareServiceCabinet(colors.cabinet, density, {
    depth: pocket,
    holes: [
      rectangleOutline<Dimension>(screen.width, screen.height, {
        x: 0,
        y: screen.y,
      }),
      // A slot goes on behind its bezel, wherever that comes to lie.
      ...slots.map(({ id }) =>
        CORNERS.map(
          ({ x, y, right: inward, up }): Node<IAutoMovieModelOutlinePoint> => ({
            part: `${id}-bezel`,
            align: { x, y },
            offset: { x: scaled<Dimension>(inward, bezel), y: scaled<Dimension>(up, bezel) },
          }),
        ),
      ),
    ],
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "atm",
    name: "cash machine",
    draw: drawMachine("atm", params, seed),
    parts: [
      ...cabinet.parts,
      ...ofDensity<Dimension>(fittingDensity, [
        {
          id: "screen",
          shape: {
            type: "box",
            width: screen.width,
            height: screen.height,
            depth: difference<Dimension>(sum<Dimension>(pocket, shelf.out), screen.depth),
          },
          color: colors.screen,
        },
        {
          id: "shelf",
          shape: {
            type: "box",
            width: quantity("width"),
            height: shelf.thickness,
            depth: shelf.out,
          },
          color: colors.fitting,
        },
        {
          id: "keypad",
          shape: {
            type: "box",
            width: sum<Dimension>(across(horizontal.length), rim),
            height: difference<Dimension>(difference<Dimension>(keypad.height, keypad.proud), shelf.top),
            depth: sum<Dimension>(across(vertical.length), rim),
          },
          color: colors.fitting,
        },
        ...keys.map(
          ({ id, color = "key" }): Node<IAutoMovieModelElement> => ({
            id: `${id}-cap`,
            shape: {
              type: "box",
              width: keypad.cap,
              height: keypad.proud,
              depth: keypad.cap,
            },
            color: colors[color] ?? color,
          }),
        ),
        // The real fascia steps out to its slots; here each has a bezel from the
        // flat front out to the slot's read depth.
        ...slots.map(
          ({ id, depth, width, height }): Node<IAutoMovieModelElement> => ({
            id: `${id}-bezel`,
            shape: {
              type: "extrusion",
              outer: rectangleOutline<Dimension>(
                sum<Dimension>(width, scaled<Dimension>(2, bezel)),
                sum<Dimension>(height, scaled<Dimension>(2, bezel)),
              ),
              holes: [rectangleOutline<Dimension>(width, height)],
              depth: difference<Dimension>(shelf.out, depth),
            },
            color: colors.bezel,
          }),
        ),
      ]),
    ],
    connections: [
      ...cabinet.connections,
      placeAt<Dimension>(
        "screen",
        { y: screen.y, z: fromEdge(screen.depth) },
        { z: "max" },
      ),
      placeAt<Dimension>(
        "shelf",
        { y: shelf.top, z: front },
        { y: "max", z: "min" },
      ),
      placeAt<Dimension>(
        "keypad",
        {
          x: across(horizontal.middle),
          y: shelf.top,
          z: key(vertical.middle),
        },
        { y: "min" },
      ),
      ...keys.map(({ id, column, row }) =>
        placeAt<Dimension>(
          `${id}-cap`,
          { x: across(column), y: keypad.height, z: key(row) },
          { y: "max" },
        ),
      ),
      ...slots.map(
        ({
          id,
          side,
          fromKey,
          y,
          depth,
        }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            cast: {
              from: { part: null, offset: { y, z: fromEdge(depth) } },
              toward: { x: side, y: 0, z: 0 },
              // The key, moved to the slot's depth, as the elevation shows it.
              stop: {
                distance: fromKey,
                from: {
                  part: null,
                  offset: { y: keypad.height, z: fromEdge(depth) },
                },
              },
            },
          },
          child: { part: `${id}-bezel`, align: { z: "max" } },
        }),
      ),
    ],
    joints: keys.map(
      ({ id }): Node<IAutoMovieModelJoint<AutoMovieArchetypeAtm.Affordance>> => ({
        id,
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: { part: `${id}-cap`, align: { y: "max" } },
        travel: keypad.travel,
        carries: [`${id}-cap`],
        rides: null,
      }),
    ),
    sites: touching([
      ...declareServiceSides(),
      ...slots.map(
        ({ id }): Node<IAutoMovieModelSite<AutoMovieArchetypeAtm.Affordance>> => ({
          id,
          at: {
            part: `${id}-bezel`,
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        }),
      ),
      {
        id: "face",
        at: {
          part: "screen",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: screen.width,
        depth: screen.height,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
