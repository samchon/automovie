import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCarriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_COLORS } from "./CART_COLORS";
import { CART_LINE } from "./CART_LINE";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;
type Value = Bind<number>;

/** Authored thickness of a wall or a door, metres. */
const WALL: number = 0.04;

/** Authored thickness of the floor and the roof, metres. */
const SHEET: number = 0.05;

/** Authored room between a wall and the hub beside it, metres. */
const BESIDE: number = 0.025;

/** Authored room between the body and the hind axle behind it, metres. */
const BEHIND: number = 0.03;

/** Authored room between the turning front wheels and the body, metres. */
const CLEAR: number = 0.05;

/** The bench: its authored depth and its place from the body's back, metres. */
const BENCH = { depth: 0.5, from: 0.05 } as const;

/** The pillar between the bench and the door, metres. */
const PILLAR: number = 0.02;

/** A door's authored stiles round its window, metres. */
const STILE: number = 0.08;

/** The driver's seat: its cushion, its depth and the drop to the feet, metres. */
const BOX = { height: 0.3, depth: 0.45, drop: 0.42 } as const;

/** Authored radius of the post over the front axle, metres. */
const POST: number = 0.035;

/** Authored thickness of the driver's footboard, metres. */
const FOOTBOARD: number = 0.03;

const PAINT = { color: CART_COLORS.coachPaint, density: MATERIAL_DENSITIES.pine } as const;
const IRON = { color: CART_COLORS.metal, density: MATERIAL_DENSITIES.wroughtIron } as const;

/** Enclosed passenger carriage. */
export function createCarriageArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCarriage.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "carriage",
    params,
    drawCart("carriage", params, seed),
    declareCarriage(params.spokes ?? 12),
  );
}

/**
 * A closed body between the hind axle, which irons hang it on, and the circle the
 * front wheels turn in. A boot runs from its front over that circle to a post on
 * the front axle and carries the driver's box and footboard.
 */
function declareCarriage(spokes: number): ICartForm[] {
  const wheelbase = quantity<Dimension>("wheelbase");
  const floor = quantity<Dimension>("floorHeight");
  const height = quantity<Dimension>("height");
  const boxHeight = quantity<Dimension>("boxHeight");
  const doorHeight = quantity<Dimension>("doorHeight");
  const doorWidth = quantity<Dimension>("doorWidth");
  const hubLength = quantity<Dimension>("hubLength");
  const axle: Value = scaled(0.5, quantity<Dimension>("axleDiameter"));
  const seat: Value = difference(quantity<Dimension>("seatHeight"), floor);
  const track: Value = difference(quantity<Dimension>("width"), hubLength);
  const front: Value = scaled(0.5, quantity<Dimension>("frontWheelDiameter"));
  const hind: Value = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const inside: Value = difference(track, sum(hubLength, 2 * BESIDE));
  const bench: Value = difference(inside, 0.1);
  const back: Value = sum(axle, BEHIND);
  const nose: Value = difference(wheelbase, sum(quantity<Dimension>("turnReach"), CLEAR));
  const long: Value = difference(nose, back);
  const wall: Value = difference(difference(height, floor), SHEET);
  // The door stands ahead of the bench, and a narrow wall ahead of the door.
  const behindDoor: number = BENCH.from + BENCH.depth + PILLAR;
  const aheadDoor: Value = difference(long, sum(doorWidth, behindDoor));
  const sill: Value = scaled(0.5, doorHeight);
  // The boot's underside, over the front wheels, and the driver's places on it.
  const under: Value = sum(quantity<Dimension>("frontWheelDiameter"), 0.04);
  const deck: Value = difference(boxHeight, BOX.height);
  const boxFront: Value = sum(wheelbase, BOX.depth / 2);
  const ahead: Value = difference(difference(quantity<Dimension>("length"), hind), wheelbase);
  return [
    ...declareCartGear({
      wheelbase,
      track,
      radii: [front, hind],
      spokes: [spokes, spokes],
      pole: quantity<Dimension>("poleLength"),
      tip: front,
      lock: quantity<Dimension>("frontLock"),
      body: { height: under, ahead },
    }),
    declareBody(),
    declareDoors(),
    declareDriver(),
  ];

  function declareBody(): ICartForm {
    const { parts, connections } = declareBoxes<Dimension>([
      {
        id: "body-floor",
        size: [inside, SHEET, long],
        on: placeCart(0, floor, back),
        by: { y: "max", z: "min" },
        ...PAINT,
      },
      {
        id: "body-roof",
        size: [inside, SHEET, long],
        on: placeCart(0, height, back),
        by: { y: "max", z: "min" },
        ...PAINT,
      },
      {
        // Walls stand on the floor's top, centred on its rear and front ends.
        id: "body-back",
        size: [inside, wall, WALL],
        on: { part: "body-floor", align: { y: "max", z: "min" } },
        by: { y: "min" },
        ...PAINT,
      },
      {
        id: "body-front",
        size: [inside, wall, WALL],
        on: { part: "body-floor", align: { y: "max", z: "max" } },
        by: { y: "min" },
        ...PAINT,
      },
      ...CART_SIDES.flatMap(({ side, sign }): Bind<IBoxRow>[] => {
        const edge = sign > 0 ? "max" : "min";
        return [
          {
            id: `body-${side}-front`,
            size: [WALL, wall, aheadDoor],
            on: { part: "body-floor", align: { x: edge, y: "max", z: "max" } },
            by: { y: "min", z: "max" },
            ...PAINT,
          },
          {
            id: `body-${side}-back`,
            size: [WALL, wall, behindDoor],
            on: { part: "body-floor", align: { x: edge, y: "max", z: "min" } },
            by: { y: "min", z: "min" },
            ...PAINT,
          },
          {
            // Over the door, up to the roof.
            id: `body-${side}-head`,
            size: [WALL, difference(wall, doorHeight), doorWidth],
            on: {
              part: "body-floor",
              align: { x: edge, y: "max", z: "max" },
              offset: { y: doorHeight, z: scaled(-1, aheadDoor) },
            },
            by: { y: "min", z: "max" },
            ...PAINT,
          },
        ];
      }),
      {
        id: "seat",
        size: [bench, seat, BENCH.depth],
        on: {
          part: "body-floor",
          align: { y: "max", z: "min" },
          offset: { z: BENCH.from },
        },
        by: { y: "min", z: "min" },
        color: CART_COLORS.cloth,
        density: MATERIAL_DENSITIES.foamRubber,
      },
    ]);
    return {
      parts: [
        ...parts,
        // Two irons from the hind axle carry the body's back.
        ...declareBars<Dimension>(
          CART_SIDES.map(({ side, sign }): Bind<IBarRow> => {
            const x = scaled<Dimension>(0.35 * sign, inside);
            return {
              id: `hind-iron-${side}`,
              radius: 0.02,
              from: { part: "rear-axle", axes: "model", offset: { x } },
              to: { part: "body-floor", align: { z: "min" }, offset: { x } },
              ...IRON,
            };
          }),
        ),
      ],
      connections,
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: { part: "seat", align: { y: "max", z: "max" } },
          depth: BENCH.depth,
          width: bench,
          back: difference(difference(wall, seat), 0.2),
        },
      ],
    };
  }

  function declareDoors(): ICartForm {
    return {
      parts: CART_SIDES.flatMap(({ side }) => [
        {
          // From its front edge back and from the floor up, with its window.
          id: `door-${side}`,
          shape: {
            type: "extrusion" as const,
            outer: rectangle(0, doorWidth, 0, doorHeight),
            holes: [
              rectangle(STILE, difference(doorWidth, STILE), sill, difference(doorHeight, STILE)),
            ],
            depth: WALL,
          },
          ...PAINT,
        },
        {
          id: `door-${side}-pane`,
          shape: {
            type: "box" as const,
            width: difference(doorWidth, 2 * STILE),
            height: difference(difference(doorHeight, STILE), sill),
            depth: 0.005,
          },
          color: "#c8d6da",
          opacity: 0.3,
          surface: "glass" as const,
          density: MATERIAL_DENSITIES.glass,
        },
      ]),
      connections: CART_SIDES.flatMap(({ side, sign }) => [
        {
          parent: {
            part: "body-floor",
            align: { x: sign > 0 ? "max" : "min", y: "max", z: "max" } as const,
            offset: { z: scaled(-1, aheadDoor) },
            turn: { y: 90 },
          },
          child: { part: `door-${side}`, align: { x: "min", y: "min" } as const },
        },
        {
          parent: {
            part: `door-${side}`,
            align: { y: "min" } as const,
            offset: { y: sill },
          },
          child: { part: `door-${side}-pane`, align: { y: "min" } as const },
        },
      ]),
      joints: CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Door`,
        kind: "hinge",
        at: {
          part: `door-${side}`,
          align: { x: "min" },
          axes: "model",
          facing: {
            out: { x: 0, y: -sign, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        carries: [`door-${side}`, `door-${side}-pane`],
        travel: quantity<Dimension>("doorSwing"),
        rides: null,
      })),
      sites: CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Aperture` as const,
        kind: "aperture" as const,
        at: {
          part: "body-floor",
          align: { x: sign > 0 ? "max" : "min", y: "max", z: "max" } as const,
          offset: { z: scaled(-1, sum(aheadDoor, scaled(0.5, doorWidth))) },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: sign },
          },
        },
        width: doorWidth,
        height: doorHeight,
      })),
      relations: CART_SIDES.map(({ side }) => ({
        type: "apart",
        things: [`door-${side}`],
        from: [`rear-wheel-${side}`, `front-wheel-${side}`],
      })),
    };
  }

  function declareDriver(): ICartForm {
    const { parts, connections } = declareBoxes<Dimension>([
      {
        id: "box",
        size: [bench, BOX.height, BOX.depth],
        on: placeCart(0, boxHeight, wheelbase),
        by: { y: "max" },
        ...PAINT,
      },
      {
        // From the body's front to the front of the driver's seat.
        id: "boot",
        size: [bench, difference(deck, under), difference(boxFront, nose)],
        on: placeCart(0, deck, boxFront),
        by: { y: "max", z: "max" },
        ...PAINT,
      },
      {
        id: "footboard",
        size: [bench, FOOTBOARD, difference(ahead, BOX.depth / 2)],
        on: placeCart(0, difference(boxHeight, BOX.drop), boxFront),
        by: { y: "max", z: "min" },
        ...PAINT,
      },
    ]);
    return {
      parts: [
        ...parts,
        ...declareBars<Dimension>([
          {
            // The front axle turns under this post, which stands just behind the
            // pivot so that the pole ahead of it is free to rise.
            id: "king-post",
            radius: POST,
            from: placeCart(0, sum(front, axle), difference(wheelbase, POST)),
            to: placeCart(0, under, difference(wheelbase, POST)),
            ...IRON,
          },
        ]),
      ],
      connections,
      sites: [
        {
          id: "box",
          kind: "seat",
          at: { part: "box", align: { y: "max", z: "max" } },
          depth: BOX.depth,
          width: bench,
        },
        // A team's reins run from the bits to these grips.
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}LineGrip` as const,
          kind: "rein" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              scaled(sign / 2, quantity<Dimension>("lineGripSpacing")),
              quantity<Dimension>("lineGripHeight"),
              sum(wheelbase, quantity<Dimension>("lineGripAhead")),
            ),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "power" as const,
          aperture: CART_LINE,
        })),
      ],
      relations: [
        {
          type: "apart",
          things: ["front-wheel-left", "front-wheel-right"],
          from: ["body-floor", "body-front", "boot", "footboard"],
        },
        { type: "apart", things: ["pole"], from: ["boot", "footboard", "king-post"] },
      ],
    };
  }
}

/** A rectangle's corners, metres. */
function rectangle(left: Value, right: Value, foot: Value, head: Value): Bind<{ x: number; y: number }>[] {
  return [
    { x: left, y: foot },
    { x: right, y: foot },
    { x: right, y: head },
    { x: left, y: head },
  ];
}
