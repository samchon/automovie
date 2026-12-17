import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCarriage } from "../../vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { boxBetween } from "../vehicle-structures/boxBetween";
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
  const { apart, ahead: hands } = AutoMovieArchetypeCart.BOX_HANDS;
  const track: number = d.width - hubs;
  const front: number = d.frontWheelDiameter / 2;
  // The body runs from the rear to behind the front wheels' reach, between the
  // rear wheels, with a door midway along each side.
  const rear: number = (d.wheelbase - d.length) / 2;
  const ahead: number = d.wheelbase - front - 0.05;
  const half: number = track / 2 - 0.15;
  const middle: number = (rear + ahead) / 2;
  const hinge: number = middle + door.width / 2;
  const latch: number = middle - door.width / 2;
  const paint = { color: AutoMovieArchetypeCart.COLORS.coachPaint };
  const across = [-half, half] as const;
  const wall = [floor, d.height] as const;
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
        boxBetween("body-floor", across, [floor - 0.05, floor], [rear, ahead], paint),
        boxBetween(
          "body-roof",
          across,
          [d.height - 0.05, d.height],
          [rear, ahead],
          paint,
        ),
        boxBetween("body-back", across, wall, [rear - 0.02, rear + 0.02], paint),
        boxBetween("body-front", across, wall, [ahead - 0.02, ahead + 0.02], paint),
        ...CART_SIDES.flatMap(({ side, sign }): IBoxRow[] => {
          const skin = [sign * half - 0.02, sign * half + 0.02] as const;
          return [
            boxBetween(`body-${side}-front`, skin, wall, [hinge, ahead], paint),
            boxBetween(`body-${side}-back`, skin, wall, [rear, latch], paint),
            boxBetween(
              `door-${side}`,
              skin,
              [floor, floor + door.height],
              [latch, hinge],
              paint,
            ),
          ];
        }),
        boxBetween(
          "seat",
          [0.05 - half, half - 0.05],
          [floor, floor + seat],
          [rear + 0.05, rear + 0.55],
          { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 },
        ),
        boxBetween(
          "box",
          [-0.5, 0.5],
          [box - 0.3, box],
          [d.wheelbase - 0.225, d.wheelbase + 0.225],
          paint,
        ),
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
            ...placeCart(sign * half, floor, middle),
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: 0, y: 0, z: sign },
            },
          },
          width: door.width,
          height: door.height,
        })),
        // The driver's two rein hands, ahead of the box at the elbow's height;
        // a team's reins run from the bits to them.
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}LineGrip` as const,
          kind: "rein" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              (sign * apart) / 2,
              box + AutoMovieArchetypeCart.REST.elbow,
              d.wheelbase + 0.225 + hands,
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
