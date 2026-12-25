import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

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
import { CART_READINGS } from "./CART_READINGS";
import { CART_SIDES } from "./CART_SIDES";
import { CART_CABIN_CONSTRAINTS } from "./CART_CABIN_CONSTRAINTS";
import type { ICartBuild } from "./ICartBuild";
import type { ICartForm } from "./ICartForm";
import { declareCartGear } from "./declareCartGear";
import { deriveCartNose } from "./deriveCartNose";
import { placeCart } from "./placeCart";
import { sitting } from "../contact-surfaces/sitting";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;
type Value = Bind<number>;

const PAINT = {
  color: "coachPaint",
  density: MATERIAL_DENSITIES.pine,
} as const;
const IRON = {
  color: "metal",
  density: MATERIAL_DENSITIES.wroughtIron,
} as const;

/**
 * A closed body between the hind axle, which irons hang it on, and the circle the
 * front wheels turn in. A boot runs from its front over that circle to a post on
 * the front axle and carries the driver's box and footboard. The width runs over the
 * hubs, and the footboard's front end closes the length.
 *
 * @param spokes How many spokes each wheel has.
 * @param surface What the tyres are made of, where a source says.
 */
export function declareCartCabin(
  spokes: number,
  surface?: AutoMovieModelMaterial,
): ICartBuild {
  const wheelbase = quantity<Dimension>("wheelbase");
  const floor = quantity<Dimension>("floorHeight");
  const height = quantity<Dimension>("height");
  const boxHeight = quantity<Dimension>("boxHeight");
  const doorHeight = quantity<Dimension>("doorHeight");
  const doorWidth = quantity<Dimension>("doorWidth");
  const hubLength = quantity<Dimension>("hubLength");
  const panel = quantity<Dimension>("wall");
  const sheet = quantity<Dimension>("board");
  const stile = quantity<Dimension>("stile");
  const sill = quantity<Dimension>("sillHeight");
  const benchDepth = quantity<Dimension>("benchDepth");
  const benchGap = quantity<Dimension>("benchGap");
  const boxDepth = quantity<Dimension>("boxDepth");
  const post: Value = scaled(0.5, quantity<Dimension>("postDiameter"));
  const axle: Value = scaled(0.5, quantity<Dimension>("axleDiameter"));
  const seat: Value = difference(quantity<Dimension>("seatHeight"), floor);
  const track = difference(quantity<Dimension>("width"), hubLength);
  const front = scaled(0.5, quantity<Dimension>("frontWheelDiameter"));
  const hind: Value = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  // The bench and the driver's places are as wide as the footboard ahead of them.
  const bench: Value = scaled(2, quantity<Dimension>("noseAcross"));
  const inside: Value = sum(bench, scaled(2, benchGap));
  const back: Value = sum(axle, quantity<Dimension>("axleGap"));
  const turnGap = quantity<Dimension>("turnGap");
  const nose: Value = difference(
    wheelbase,
    sum(quantity<Dimension>("turnReach"), turnGap),
  );
  const long: Value = difference(nose, back);
  const wall: Value = difference(difference(height, floor), sheet);
  // The door stands ahead of the bench, and a narrow wall ahead of the door.
  const behindDoor: Value = sum(
    sum(benchGap, benchDepth),
    quantity<Dimension>("pillar"),
  );
  const aheadDoor: Value = difference(long, sum(doorWidth, behindDoor));
  // The boot's underside, over the front wheels, and the driver's places on it.
  const under: Value = sum(quantity<Dimension>("frontWheelDiameter"), turnGap);
  const deck: Value = difference(boxHeight, quantity<Dimension>("boxRise"));
  const boxFront: Value = sum(wheelbase, scaled(0.5, boxDepth));
  const ahead: Value = sum(
    quantity<Dimension>("noseAlong"),
    quantity<Dimension>("poleHitch"),
  );
  const forms: ICartForm[] = [
    ...declareCartGear({
      wheelbase,
      track,
      radii: [front, hind],
      spokes: [spokes, spokes],
      pole: quantity<Dimension>("poleLength"),
      tip: front,
      lock: quantity<Dimension>("frontLock"),
      ...(surface === undefined ? {} : { surface }),
    }),
    declareBody(),
    declareDoors(),
    declareDriver(),
  ];
  return {
    forms,
    constraints: CART_CABIN_CONSTRAINTS,
    laws: {
      // How far a front wheel reaches from the pivot it turns about: over its rim's
      // outer face and along to its tread.
      turnAcross: scaled(0.5, sum(track, quantity<Dimension>("wheelWidth"))),
      turnAlong: front,
      turnReach: { type: "distance", offsets: ["turnAcross", "turnAlong"] },
      // The driver's footboard is what the pole comes under.
      ...deriveCartNose({
        half: { width: 0.5, hubLength: -1, hubGap: -1, benchGap: -1 },
        front: { length: 1, wheelDiameter: -0.5 },
        under: { boxHeight: 1, footDrop: -1, footboard: -1 },
      }),
    },
  };

  function declareBody(): ICartForm {
    const { parts, connections } = declareBoxes<Dimension>([
      {
        id: "body-floor",
        size: [inside, sheet, long],
        on: placeCart(0, floor, back),
        by: { y: "max", z: "min" },
        ...PAINT,
      },
      {
        id: "body-roof",
        size: [inside, sheet, long],
        on: placeCart(0, height, back),
        by: { y: "max", z: "min" },
        ...PAINT,
      },
      {
        // Walls stand on the floor's top, centred on its rear and front ends.
        id: "body-back",
        size: [inside, wall, panel],
        on: { part: "body-floor", align: { y: "max", z: "min" } },
        by: { y: "min" },
        ...PAINT,
      },
      {
        id: "body-front",
        size: [inside, wall, panel],
        on: { part: "body-floor", align: { y: "max", z: "max" } },
        by: { y: "min" },
        ...PAINT,
      },
      ...CART_SIDES.flatMap(({ side, sign }): Bind<IBoxRow>[] => {
        const edge = sign > 0 ? "max" : "min";
        return [
          {
            id: `body-${side}-front`,
            size: [panel, wall, aheadDoor],
            on: { part: "body-floor", align: { x: edge, y: "max", z: "max" } },
            by: { y: "min", z: "max" },
            ...PAINT,
          },
          {
            id: `body-${side}-back`,
            size: [panel, wall, behindDoor],
            on: { part: "body-floor", align: { x: edge, y: "max", z: "min" } },
            by: { y: "min", z: "min" },
            ...PAINT,
          },
          {
            // Over the door, up to the roof.
            id: `body-${side}-head`,
            size: [panel, difference(wall, doorHeight), doorWidth],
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
        size: [bench, seat, benchDepth],
        on: {
          part: "body-floor",
          align: { y: "max", z: "min" },
          offset: { z: benchGap },
        },
        by: { y: "min", z: "min" },
        color: "cloth",
        density: MATERIAL_DENSITIES.foamRubber,
      },
    ]);
    return {
      parts: [
        ...parts,
        // Two irons from the hind axle carry the body's back under the bench's ends.
        ...declareBars<Dimension>(
          CART_SIDES.map(({ side, sign }): Bind<IBarRow> => {
            const x = scaled<Dimension>(sign / 2, bench);
            return {
              id: `hind-iron-${side}`,
              radius: scaled(0.5, quantity<Dimension>("ironDiameter")),
              from: { part: "rear-axle", axes: "model", offset: { x } },
              to: { part: "body-floor", align: { z: "min" }, offset: { x } },
              ...IRON,
            };
          }),
        ),
      ],
      // The walls stand on the floor's edges and pass through each other at its corners.
      fits: [
        ...["front", "back"].map((end) => ({
          parts: [`body-${end}`, ...CART_SIDES.map(({ side }) => `body-${side}-${end}`)],
          depth: scaled(0.5, panel),
        })),
        // The irons start in the hind axle and are let into the floor's edge.
        { parts: ["rear-axle", ...CART_SIDES.map(({ side }) => `hind-iron-${side}`)], depth: axle },
        {
          parts: ["body-floor", ...CART_SIDES.map(({ side }) => `hind-iron-${side}`)],
          depth: scaled(0.5, quantity<Dimension>("ironDiameter")),
        },
      ],
      connections,
      sites: [
        sitting({
          id: "seat",
          at: { part: "seat", align: { y: "max", z: "max" } },
          depth: benchDepth,
          width: bench,
        }),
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
              rectangle(stile, difference(doorWidth, stile), sill, difference(doorHeight, stile)),
            ],
            depth: panel,
          },
          ...PAINT,
        },
        {
          id: `door-${side}-pane`,
          shape: {
            type: "box" as const,
            width: difference(doorWidth, scaled(2, stile)),
            height: difference(difference(doorHeight, stile), sill),
            depth: quantity<Dimension>("pane"),
          },
          color: "glass",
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
            align: { x: "center", y: "min" } as const,
            offset: { y: sill },
          },
          child: { part: `door-${side}-pane`, align: { y: "min" } as const },
        },
      ]),
      joints: CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Door`,
        kind: "hinge",
        // On the outer face, so that the opened leaf stands clear of the wall
        // ahead of it.
        at: {
          part: `door-${side}`,
          align: { x: "min", z: sign > 0 ? "max" : "min" },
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
        things: [`door-${side}`, `door-${side}-pane`],
        from: [
          `rear-wheel-${side}`,
          `front-wheel-${side}`,
          `body-${side}-front`,
          `body-${side}-back`,
          `body-${side}-head`,
        ],
      })),
    };
  }

  function declareDriver(): ICartForm {
    const { parts, connections } = declareBoxes<Dimension>([
      {
        id: "box",
        size: [bench, quantity<Dimension>("boxRise"), boxDepth],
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
        size: [bench, quantity<Dimension>("footboard"), difference(ahead, scaled(0.5, boxDepth))],
        on: placeCart(0, difference(boxHeight, quantity<Dimension>("footDrop")), boxFront),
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
            radius: post,
            from: placeCart(0, sum(front, axle), difference(wheelbase, post)),
            to: placeCart(0, under, difference(wheelbase, post)),
            ...IRON,
          },
        ]),
      ],
      connections,
      sites: [
        sitting({
          id: "box",
          at: { part: "box", align: { y: "max", z: "max" } },
          depth: boxDepth,
          width: bench,
        }),
        // A team's reins run from the bits to these grips.
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}LineGrip` as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              scaled(sign / 2, quantity<Dimension>("lineGripSpacing")),
              quantity<Dimension>("lineGripHeight"),
              sum(wheelbase, quantity<Dimension>("lineGripAhead")),
            ),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          aperture: CART_READINGS.line,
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
function rectangle(
  left: Value,
  right: Value,
  foot: Value,
  head: Value,
): Bind<{ x: number; y: number }>[] {
  return [
    { x: left, y: foot },
    { x: right, y: foot },
    { x: right, y: head },
    { x: left, y: head },
  ];
}
