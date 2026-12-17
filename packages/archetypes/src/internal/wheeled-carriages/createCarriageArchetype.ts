import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCarriage } from "../../vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCarriage.Dimension
> {
  const dimensions = drawCart("carriage", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareCarriage(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/** A closed body behind the driver's box, on a running gear with a pole. */
function declareCarriage(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const { hubs, floor, seat, box, door, pole, lock } =
    AutoMovieArchetypeCart.CARRIAGE;
  const { apart, ahead: reach } = AutoMovieArchetypeCart.BOX_HANDS;
  const track: number = d.width - hubs;
  const front: number = d.frontWheelDiameter / 2;
  // The body runs from the rear to behind the front wheels' reach, between the
  // rear wheels, with a door midway along each side.
  const rear: number = (d.wheelbase - d.length) / 2;
  const long: number = d.wheelbase - front - 0.05 - rear;
  const half: number = track / 2 - 0.15;
  const wall: number = d.height - floor;
  const paint = { color: AutoMovieArchetypeCart.COLORS.coachPaint };
  return [
    ...declareCartGear({
      wheelbase: d.wheelbase,
      track,
      radii: [front, d.wheelDiameter / 2],
      spokes: [12, 12],
      pole,
      tip: front,
      lock,
    }),
    {
      ...declareBoxes([
        {
          id: "body-floor",
          size: [2 * half, 0.05, long],
          on: placeCart(0, floor, rear),
          by: { y: "max", z: "min" },
          ...paint,
        },
        {
          id: "body-roof",
          size: [2 * half, 0.05, long],
          on: placeCart(0, d.height, rear),
          by: { y: "max", z: "min" },
          ...paint,
        },
        {
          // Walls stand on the floor's top, centred on its rear and front ends.
          id: "body-back",
          size: [2 * half, wall, 0.04],
          on: { part: "body-floor", align: { y: "max", z: "min" } },
          by: { y: "min" },
          ...paint,
        },
        {
          id: "body-front",
          size: [2 * half, wall, 0.04],
          on: { part: "body-floor", align: { y: "max", z: "max" } },
          by: { y: "min" },
          ...paint,
        },
        ...CART_SIDES.flatMap(({ side, sign }): IBoxRow[] => {
          const edge = sign > 0 ? "max" : "min";
          return [
            {
              id: `body-${side}-front`,
              size: [0.04, wall, (long - door.width) / 2],
              on: {
                part: "body-floor",
                align: { x: edge, y: "max", z: "max" },
              },
              by: { y: "min", z: "max" },
              ...paint,
            },
            {
              id: `body-${side}-back`,
              size: [0.04, wall, (long - door.width) / 2],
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
              size: [0.04, door.height, door.width],
              on: { part: "body-floor", align: { x: edge, y: "max" } },
              by: { y: "min" },
              ...paint,
            },
          ];
        }),
        {
          id: "seat",
          size: [2 * half - 0.1, seat, 0.5],
          on: {
            part: "body-floor",
            align: { y: "max", z: "min" },
            offset: { z: 0.05 },
          },
          by: { y: "min", z: "min" },
          color: AutoMovieArchetypeCart.COLORS.cloth,
          density: 0.2,
        },
        {
          id: "box",
          size: [1, 0.3, 0.45],
          on: placeCart(0, box, d.wheelbase),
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
        travel: door.swing,
        rides: null,
      })),
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: { part: "seat", align: { y: "max", z: "max" } },
          depth: 0.5,
          width: 2 * half - 0.1,
          back: d.height - floor - seat - 0.2,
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
          width: door.width,
          height: door.height,
        })),
        // A team's reins run from the bits to these grips, ahead of the box at
        // the elbow's height.
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}LineGrip` as const,
          kind: "rein" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              (sign * apart) / 2,
              box + AutoMovieArchetypeCart.REST.elbow,
              d.wheelbase + 0.225 + reach,
            ),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "power" as const,
          aperture: AutoMovieArchetypeCart.LINE,
        })),
      ],
    },
  ];
}
