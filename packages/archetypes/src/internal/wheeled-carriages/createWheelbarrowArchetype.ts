import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "../vehicle-structures/AXLE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_BARROW_CONSTRAINTS } from "./CART_BARROW_CONSTRAINTS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { designCart } from "./designCart";
import { placeCart } from "./placeCart";

/** Wheelbarrow. */
export function createWheelbarrowArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWheelbarrow.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart(
      "wheelbarrow",
      { forms: [declareWheelbarrow()], constraints: CART_BARROW_CONSTRAINTS },
      params,
    ),
    params,
    seed,
  );
}
type Dimension = AutoMovieArchetypeCart.Dimension;

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

/**
 * A tray that opens upward, on a tubular frame whose two rails run back from the
 * wheel's axle under the tray and rise behind it to the handles. A leg and its
 * stay stand under each rail, and a brace holds the tray's nose over the wheel.
 */
function declareWheelbarrow(): ICartForm {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const handleHeight = quantity<Dimension>("handleHeight");
  const handleSpacing = quantity<Dimension>("handleSpacing");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const gripLength = quantity<Dimension>("gripLength");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const trayLength = quantity<Dimension>("trayLength");
  const trayHeight = quantity<Dimension>("trayHeight");
  const sheet = quantity<Dimension>("sheet");
  const floorLength = quantity<Dimension>("trayFloorLength");
  const floorWidth = quantity<Dimension>("trayFloorWidth");
  const nose = quantity<Dimension>("trayNose");
  const tube = quantity<Dimension>("frameTube");
  const wheel = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const grip = scaled(0.5, gripDiameter);
  const rail = scaled(0.5, tube);
  const back = scaled(-0.5, length);
  const axle = difference(scaled(0.5, length), wheel);
  // The tray's floor, by its front and rear edges along the barrow.
  const floorFront = difference(axle, quantity<Dimension>("trayBehind"));
  const floorBack = difference(floorFront, floorLength);
  const brim = sum(trayHeight, quantity<Dimension>("trayDepth"));
  // The rails bend up to the handles just behind the floor they carry.
  const bend = difference(floorBack, tube);
  const deck = difference(trayHeight, rail);
  const beside = sum(
    sum(scaled(0.5, wheelWidth), quantity<Dimension>("wheelRoom")),
    rail,
  );
  const spread = scaled(0.5, quantity<Dimension>("frameWidth"));

  const steel = {
    color: "steel",
    density: MATERIAL_DENSITIES.steel,
    hollow: quantity<Dimension>("frameWall"),
  };
  const painted = { color: "tray", density: MATERIAL_DENSITIES.steel };
  const seat = difference(wheel, quantity<Dimension>("tyreDepth"));
  const rim = quantity<Dimension>("rimWidth");
  const ring = (
    y: Bind<number>,
    x: Bind<number>,
    behind: Bind<number>,
    ahead: Bind<number>,
  ): Bind<IAutoMovieVector3>[] => [
    { x: scaled(-1, x), y, z: behind },
    { x, y, z: behind },
    { x, y, z: ahead },
    { x: scaled(-1, x), y, z: ahead },
  ];
  const mouth = sum(floorFront, nose);
  const tail = difference(mouth, trayLength);
  return {
    parts: [
      {
        id: "tray",
        ...painted,
        shape: { type: "box", width: floorWidth, height: sheet, depth: floorLength },
      },
      {
        // The four walls, sloping out from the floor's edges to the brim.
        id: "trayWalls",
        ...painted,
        shape: {
          type: "loft",
          closed: true,
          outer: [
            ring(trayHeight, scaled(0.5, floorWidth), floorBack, floorFront),
            ring(brim, scaled(0.5, width), tail, mouth),
          ],
          inner: [
            ring(
              trayHeight,
              difference(scaled(0.5, floorWidth), sheet),
              sum(floorBack, sheet),
              difference(floorFront, sheet),
            ),
            ring(
              brim,
              difference(scaled(0.5, width), sheet),
              sum(tail, sheet),
              difference(mouth, sheet),
            ),
          ],
        },
      },
      {
        id: "wheel",
        color: "rubber",
        density: MATERIAL_DENSITIES.rubber,
        surface: "rubber",
        shape: {
          type: "tube",
          stations: [-0.5, 0.5].map((share) => ({
            y: scaled(share, wheelWidth),
            outer: wheel,
            inner: seat,
          })),
        },
      },
      {
        // A pressed disc between the tyre and the axle it turns on.
        id: "wheelRim",
        color: "steel",
        density: MATERIAL_DENSITIES.aluminium,
        shape: {
          type: "tube",
          stations: [-0.5, 0.5].map((share) => ({
            y: scaled(share, rim),
            outer: seat,
            inner: rail,
          })),
        },
      },
      ...declareBars<Dimension>([
        {
          id: "axle",
          radius: rail,
          from: placeCart(scaled(-1, beside), wheel, axle),
          to: placeCart(beside, wheel, axle),
          color: "steel",
          density: MATERIAL_DENSITIES.steel,
        },
        ...CART_SIDES.flatMap(({ side, sign }): Bind<IBarRow>[] => {
          const knee = placeCart(scaled(sign, spread), deck, bend);
          const hand = scaled(scaled<never>(0.5, sign), handleSpacing);
          return [
            {
              id: `rail-${side}`,
              radius: rail,
              from: placeCart(scaled(sign, beside), wheel, axle),
              to: knee,
              ...steel,
            },
            {
              id: `handle-${side}`,
              radius: rail,
              from: knee,
              to: { part: `grip-${side}`, align: { y: "max" } },
              ...steel,
            },
            {
              id: `grip-${side}`,
              radius: grip,
              from: placeCart(hand, handleHeight, back),
              to: placeCart(hand, handleHeight, sum(back, gripLength)),
              color: "rubber",
              density: MATERIAL_DENSITIES.rubber,
            },
            {
              id: `leg-${side}`,
              radius: rail,
              from: placeCart(scaled(sign, spread), 0, bend),
              to: knee,
              ...steel,
            },
            {
              // From the leg's foot forward to the middle of the rail.
              id: `stay-${side}`,
              radius: rail,
              from: placeCart(scaled(sign, spread), tube, bend),
              to: { part: `rail-${side}` },
              ...steel,
            },
            {
              // Up beside the wheel to the brim of the tray's nose.
              id: `brace-${side}`,
              radius: rail,
              from: placeCart(scaled(sign, beside), wheel, axle),
              to: placeCart(scaled(sign, beside), brim, mouth),
              ...steel,
            },
          ];
        }),
      ]),
    ],
    // The frame's tubes meet in their axes, the grips' and the tray's nose between them.
    fits: [
      {
        parts: [
          "axle", "trayWalls",
          ...CART_SIDES.flatMap(({ side }) =>
            ["rail", "handle", "grip", "leg", "stay", "brace"].map((bar) => `${bar}-${side}`),
          ),
        ],
        depth: rail,
      },
      { parts: ["tray", "trayWalls"], depth: sheet },
    ],
    connections: [
      {
        parent: placeCart(0, trayHeight, floorFront),
        child: { part: "tray", align: { y: "min", z: "max" } },
      },
      { parent: { part: null }, child: { part: "trayWalls" } },
      ...["wheel", "wheelRim"].map((part) => ({
        parent: { ...placeCart(0, wheel, axle), ...AXLE },
        child: { part },
      })),
    ],
    joints: [
      {
        id: "wheelSpin",
        kind: "hinge",
        endless: true,
        at: { ...placeCart(0, wheel, axle), ...AXLE },
        rollingRadius: wheel,
        strength: FREE_AXLE,
        carries: ["wheel", "wheelRim"],
        rides: null,
      },
    ],
    pairs: [["leftGrip", "rightGrip"]],
    sites: [
      ...CART_SIDES.map(({ side }) => ({
        id: `${side}Grip` as const,
        symmetry: "round" as const,
        at: {
          part: `grip-${side}`,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: gripDiameter,
        length: gripLength,
      })),
      {
        id: "load",
        at: { part: "tray", align: { y: "max" } },
        width: difference(floorWidth, scaled(2, sheet)),
        depth: difference(floorLength, scaled(2, sheet)),
      },
    ],
    relations: [
      {
        type: "apart",
        things: ["wheel"],
        from: ["tray", "trayWalls", "rail-left", "rail-right", "brace-left", "brace-right"],
      },
      { type: "apart", things: ["trayWalls"], from: ["handle-left", "handle-right"] },
    ],
  };
}
