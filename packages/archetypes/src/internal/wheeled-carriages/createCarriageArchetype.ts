import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCarriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_LINE } from "./CART_LINE";
import { CART_COLORS } from "./CART_COLORS";
import { CART_CARRIAGE } from "./CART_CARRIAGE";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart("carriage", params, drawCart("carriage", params, seed), declareCarriage());
}

/** A closed body behind the driver's box, on a running gear with a pole. */
function declareCarriage(): ICartForm[] {
  const d = {
    boxHeight: { dimension: "boxHeight" },
    doorHeight: { dimension: "doorHeight" },
    doorWidth: { dimension: "doorWidth" },
    floorHeight: { dimension: "floorHeight" },
    frontWheelDiameter: { dimension: "frontWheelDiameter" },
    height: { dimension: "height" },
    length: { dimension: "length" },
    lineGripAhead: { dimension: "lineGripAhead" },
    lineGripHeight: { dimension: "lineGripHeight" },
    lineGripSpacing: { dimension: "lineGripSpacing" },
    poleLength: { dimension: "poleLength" },
    seatHeight: { dimension: "seatHeight" },
    wheelbase: { dimension: "wheelbase" },
    wheelDiameter: { dimension: "wheelDiameter" },
    width: { dimension: "width" },
  } as const;
  const { hubs, lock, swing } = CART_CARRIAGE;
  const floor = d.floorHeight;
  const seat = { operator: "-", left: d.seatHeight, right: floor } as const;
  const track = { operator: "-", left: d.width, right: hubs } as const;
  const front = { operator: "*", left: 0.5, right: d.frontWheelDiameter } as const;
  // The body runs from the rear to behind the front wheels' reach, between the
  // rear wheels, with a door midway along each side.
  const rear = { operator: "-", left: { operator: "*", left: 0.5, right: d.wheelbase }, right: { operator: "*", left: 0.5, right: d.length } } as const;
  const long = { operator: "-", left: { operator: "-", left: { operator: "-", left: d.wheelbase, right: front }, right: 0.05 }, right: rear } as const;
  const inside = { operator: "-", left: track, right: 0.3 } as const;
  const bench = { operator: "-", left: inside, right: 0.1 } as const;
  // Each side's wall runs from an end of the body to the door.
  const flank = { operator: "-", left: { operator: "*", left: 0.5, right: long }, right: { operator: "*", left: 0.5, right: d.doorWidth } } as const;
  const wall = { operator: "-", left: d.height, right: floor } as const;
  const paint = { color: CART_COLORS.coachPaint };
  return [
    ...declareCartGear({
      wheelbase: d.wheelbase,
      track,
      radii: [front, { operator: "*", left: 0.5, right: d.wheelDiameter }],
      spokes: [12, 12],
      pole: d.poleLength,
      tip: front,
      lock,
    }),
    {
      ...declareBoxes<AutoMovieArchetypeCart.Dimension>([
        {
          id: "body-floor",
          size: [inside, 0.05, long],
          on: placeCart(0, floor, rear),
          by: { y: "max", z: "min" },
          ...paint,
        },
        {
          id: "body-roof",
          size: [inside, 0.05, long],
          on: placeCart(0, d.height, rear),
          by: { y: "max", z: "min" },
          ...paint,
        },
        {
          // Walls stand on the floor's top, centred on its rear and front ends.
          id: "body-back",
          size: [inside, wall, 0.04],
          on: { part: "body-floor", align: { y: "max", z: "min" } },
          by: { y: "min" },
          ...paint,
        },
        {
          id: "body-front",
          size: [inside, wall, 0.04],
          on: { part: "body-floor", align: { y: "max", z: "max" } },
          by: { y: "min" },
          ...paint,
        },
        ...CART_SIDES.flatMap(({ side, sign }): Bind<IBoxRow>[] => {
          const edge = sign > 0 ? "max" : "min";
          return [
            {
              id: `body-${side}-front`,
              size: [0.04, wall, flank],
              on: {
                part: "body-floor",
                align: { x: edge, y: "max", z: "max" },
              },
              by: { y: "min", z: "max" },
              ...paint,
            },
            {
              id: `body-${side}-back`,
              size: [0.04, wall, flank],
              on: {
                part: "body-floor",
                align: { x: edge, y: "max", z: "min" },
              },
              by: { y: "min", z: "min" },
              ...paint,
            },
            {
              // Midway along the side.
              id: `door-${side}`,
              size: [0.04, d.doorHeight, d.doorWidth],
              on: { part: "body-floor", align: { x: edge, y: "max" } },
              by: { y: "min" },
              ...paint,
            },
          ];
        }),
        {
          id: "seat",
          size: [bench, seat, 0.5],
          on: {
            part: "body-floor",
            align: { y: "max", z: "min" },
            offset: { z: 0.05 },
          },
          by: { y: "min", z: "min" },
          color: CART_COLORS.cloth,
          // Authored, against the other parts: a padded seat.
          density: 0.2,
        },
        {
          id: "box",
          size: [1, 0.3, 0.45],
          on: placeCart(0, d.boxHeight, d.wheelbase),
          by: { y: "max" },
          ...paint,
        },
      ]),
      joints: CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Door`,
        kind: "hinge",
        at: {
          part: `door-${side}`,
          align: { z: "max" },
          facing: {
            out: { x: 0, y: -sign, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        carries: [`door-${side}`],
        travel: swing,
        rides: null,
      })),
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: { part: "seat", align: { y: "max", z: "max" } },
          depth: 0.5,
          width: bench,
          back: { operator: "-", left: { operator: "-", left: wall, right: seat }, right: 0.2 },
        },
        {
          id: "box",
          kind: "seat",
          at: { part: "box", align: { y: "max", z: "max" } },
          depth: 0.45,
          width: 1,
        },
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}Aperture` as const,
          kind: "aperture" as const,
          at: {
            part: "body-floor",
            align: { x: sign > 0 ? "max" : "min", y: "max" } as const,
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: 0, y: 0, z: sign },
            },
          },
          width: d.doorWidth,
          height: d.doorHeight,
        })),
        // A team's reins run from the bits to these grips.
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}LineGrip` as const,
          kind: "rein" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              { operator: "*", left: sign / 2, right: d.lineGripSpacing },
              d.lineGripHeight,
              { operator: "+", left: d.wheelbase, right: d.lineGripAhead },
            ),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "power" as const,
          aperture: CART_LINE,
        })),
      ],
    },
  ];
}
