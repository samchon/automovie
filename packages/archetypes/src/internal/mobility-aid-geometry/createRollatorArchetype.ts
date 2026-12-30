import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { ROLLATOR_BUILD } from "./ROLLATOR_BUILD";
import { ROLLATOR_COLORS } from "./ROLLATOR_COLORS";
import { ROLLATOR_UNITS } from "./ROLLATOR_UNITS";
import { rollatorFits } from "./rollatorFits";

type Dimension = AutoMovieArchetypeWalker.RollatorDimension;

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

/** Each side of the frame, and the turn that lays a wheel's own `+Y` outward. */
const SIDES = [
  {
    side: "Left",
    grip: "leftGrip",
    brake: "leftBrakeLever",
    sign: 1,
    outward: { z: -90 },
  },
  {
    side: "Right",
    grip: "rightGrip",
    brake: "rightBrakeLever",
    sign: -1,
    outward: { z: 90 },
  },
] as const;

/**
 * A four-wheeled rollator with the user behind it at `-Z`: two side frames held
 * apart by a bar behind the seat and one under its front edge, a handle running
 * back from each rear post with a squeeze brake lever hung under its grip, and
 * a seat that lies on the side rails and folds up about its rear edge. The front
 * wheels trail in forks that swivel under the front legs. A squeezed lever holds
 * the rear wheel on its side.
 */
export function createRollatorArchetype(
  params: AutoMovieArchetypeWalker.IRollatorParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWalker.RollatorAffordance,
  Dimension
> {
  const { build, colors: stated, id, location, variant, ...sizes } = params;
  const made = { ...ROLLATOR_BUILD, ...build };
  const { grip: gripWidth, rod, lever, rim, trail } = made;
  const colors = { ...ROLLATOR_COLORS, ...stated };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const diameter = quantity<Dimension>("diameter");
  const wheelDiameter = quantity<Dimension>("wheelDiameter");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const seatHeight = quantity<Dimension>("seatHeight");
  const seatDepth = quantity<Dimension>("seatDepth");
  const gripLength = quantity<Dimension>("gripLength");
  const radius = scaled(0.5, diameter);
  const thin = scaled(rod, radius);
  const wheelRadius = scaled(0.5, wheelDiameter);
  // The wheels' inner faces, and the frame tubes a little inside them.
  const wheelX = difference(scaled(0.5, width), wheelWidth);
  const x = difference(wheelX, scaled(made.inset, diameter));
  const frontZ = difference(scaled(0.5, depth), wheelRadius);
  const backZ = scaled(-1, frontZ);
  // A front fork's pin, upright over the middle of its wheel's width.
  const pinX = sum(wheelX, scaled(0.5, wheelWidth));
  const pinZ = sum(frontZ, scaled(trail, wheelDiameter));
  const crownY = sum(wheelDiameter, thin);
  const crownRise = scaled(made.crownRise, diameter);
  const crownTop = sum(crownY, crownRise);
  const yokeY = sum(crownY, scaled(0.5, crownRise));
  // A grip's top stands at the handle height.
  const gripRadius = scaled(gripWidth, radius);
  const gripY = difference(quantity<Dimension>("height"), gripRadius);
  const leverY = difference(gripY, scaled(lever.drop, diameter));
  const leverZ = difference(backZ, scaled(made.leverBehind, diameter));
  const gripZ = difference(backZ, scaled(made.gripBehind, diameter));
  const gripEndZ = difference(gripZ, gripLength);
  const seatZ = sum(backZ, scaled(made.seatAhead, diameter));
  const railZ = sum(seatZ, seatDepth);
  const seatWidth = scaled(2, x);
  const wheels = SIDES.flatMap(({ side, sign, outward }) =>
    (["front", "rear"] as const).map((end) => ({
      id: `${end}${side}Wheel` as const,
      sign,
      outward,
      z: end === "front" ? frontZ : backZ,
      swivel: end === "front" ? (`front${side}Swivel` as const) : null,
    })),
  );
  return {
    type: "model",
    location,
    id: id ?? variant,
    name: variant,
    draw: authoredDraw<Dimension>(variant, ROLLATOR_UNITS, sizes, seed, rollatorFits(made)),
    stands: true,
    parts: [
      ...SIDES.flatMap(({ side, grip, sign }) => {
        const at = scaled(sign, x);
        const metal = colors.frame;
        return [
          rodPart<Dimension>(
            `post${side}`,
            radius,
            { x: at, y: wheelRadius, z: backZ },
            { x: at, y: gripY, z: backZ },
            metal,
            false,
          ),
          rodPart<Dimension>(
            `fork${side}`,
            radius,
            { x: scaled(sign, pinX), y: crownTop, z: pinZ },
            { x: at, y: seatHeight, z: railZ },
            metal,
            false,
          ),
          roundPart<Dimension>(`crown${side}`, scaled(made.crown, radius), crownRise, colors.crowns),
          rodPart<Dimension>(
            `yoke${side}`,
            thin,
            { x: scaled(sign, pinX), y: yokeY, z: pinZ },
            { x: at, y: yokeY, z: pinZ },
            metal,
            true,
          ),
          rodPart<Dimension>(
            `arm${side}`,
            thin,
            { x: at, y: yokeY, z: pinZ },
            { x: at, y: wheelRadius, z: frontZ },
            metal,
            true,
          ),
          rodPart<Dimension>(
            `rail${side}`,
            radius,
            { x: at, y: seatHeight, z: backZ },
            { x: at, y: seatHeight, z: railZ },
            metal,
            false,
          ),
          rodPart<Dimension>(
            `handle${side}`,
            radius,
            { x: at, y: gripY, z: backZ },
            { x: at, y: gripY, z: gripEndZ },
            metal,
            false,
          ),
          roundPart<Dimension>(grip, gripRadius, gripLength, colors.grips, radius),
          rodPart<Dimension>(
            `bracket${side}`,
            thin,
            { x: at, y: gripY, z: leverZ },
            { x: at, y: leverY, z: leverZ },
            metal,
            false,
          ),
          rodPart<Dimension>(
            `lever${side}`,
            thin,
            { x: at, y: leverY, z: leverZ },
            {
              x: at,
              y: leverY,
              z: difference(gripZ, scaled(lever.reach, gripLength)),
            },
            colors.levers,
            false,
          ),
        ];
      }),
      ...(
        [
          ["rearBar", backZ],
          ["frontBar", railZ],
        ] as const
      ).map(([id, z]) =>
        rodPart<Dimension>(
          id,
          radius,
          { x: scaled(-1, x), y: seatHeight, z },
          { x, y: seatHeight, z },
          colors.frame,
          false,
        ),
      ),
      bevelledBlock<Dimension>(
        "seat",
        { x: seatWidth, y: scaled(made.seat, diameter), z: seatDepth },
        scaled(made.seatBevel, diameter),
        colors.seat,
      ),
      ...wheels.flatMap(({ id, sign, z }) => [
        roundPart<Dimension>(id, wheelRadius, wheelWidth, colors.tyres, scaled(rim, wheelRadius)),
        roundPart<Dimension>(
          `${id}Rim`,
          scaled(rim, wheelRadius),
          scaled(made.rimWidth, wheelWidth),
          colors.rims,
          thin,
        ),
        rodPart<Dimension>(
          `${id}Axle`,
          thin,
          { x: scaled(sign, x), y: wheelRadius, z },
          { x: scaled(sign, sum(wheelX, scaled(made.axle, wheelWidth))), y: wheelRadius, z },
          colors.frame,
          false,
        ),
      ]),
    ],
    // The tubes of each side frame meet in their axes, and so do those of a front fork.
    fits: SIDES.flatMap(({ side, grip }) => [
      {
        parts: [
          `post${side}`, `fork${side}`, `rail${side}`, `handle${side}`, grip, `bracket${side}`,
          `lever${side}`, `rear${side}WheelAxle`, "rearBar", "frontBar",
        ],
        depth: radius,
      },
      {
        parts: [`fork${side}`, `crown${side}`, `yoke${side}`, `arm${side}`, `front${side}WheelAxle`],
        depth: scaled(made.crown, radius),
      },
    ]),
    connections: [
      ...SIDES.map(({ grip, sign }) =>
        placeAt<Dimension>(
          grip,
          { x: scaled(sign, x), y: gripY, z: gripEndZ },
          undefined,
          FORWARD,
        ),
      ),
      ...SIDES.map(({ side, sign }) =>
        placeAt<Dimension>(`crown${side}`, {
          x: scaled(sign, pinX),
          y: crownY,
          z: pinZ,
        }),
      ),
      placeAt<Dimension>(
        "seat",
        { y: sum(seatHeight, radius), z: seatZ },
        { y: "min", z: "min" },
      ),
      ...wheels.flatMap(({ id, sign, outward, z }) => [
        placeAt<Dimension>(
          id,
          { x: scaled(sign, wheelX), y: wheelRadius, z },
          undefined,
          outward,
        ),
        placeAt<Dimension>(
          `${id}Rim`,
          {
            x: scaled(sign, sum(wheelX, scaled(difference<Dimension>(1, made.rimWidth), scaled(0.5, wheelWidth)))),
            y: wheelRadius,
            z,
          },
          undefined,
          outward,
        ),
      ]),
    ],
    joints: [
      // A squeeze raises the lever's rear end toward its grip.
      ...SIDES.map(({ side, brake }) => ({
        id: brake,
        kind: "hinge" as const,
        at: {
          part: `lever${side}`,
          align: { y: "min" as const },
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("brakeTravel"),
        carries: [`lever${side}`],
        rides: null,
      })),
      {
        id: "seatFold",
        kind: "hinge",
        at: {
          part: "seat",
          align: { z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("seatFoldTravel"),
        carries: ["seat"],
        rides: null,
      },
      ...SIDES.map(({ side, sign }) => ({
        id: `front${side}Swivel` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: {
          part: null,
          offset: { x: scaled<Dimension>(sign, pinX), y: crownTop, z: pinZ },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [
          `crown${side}`,
          `yoke${side}`,
          `arm${side}`,
          `front${side}WheelAxle`,
        ],
        rides: null,
      })),
      ...wheels.map(({ id, swivel }) => ({
        id: `${id}Spin` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: {
          part: id,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rollingRadius: wheelRadius,
        carries: [id, `${id}Rim`],
        rides: swivel,
      })),
    ],
    sites: touching([
      ...SIDES.map(({ grip }) => ({
        id: grip,
        symmetry: "round" as const,
        at: {
          part: grip,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: scaled<Dimension>(gripWidth, diameter),
        length: gripLength,
      })),
      ...SIDES.map(({ brake, side }) => ({
        id: `${brake}Push` as const,
        surface: { type: "point" as const },
        at: {
          part: `lever${side}`,
          align: { y: "max" as const },
          axes: "model" as const,
          offset: { y: scaled(-1, thin), z: scaled(2, thin) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: brake,
      })),
      {
        id: "seat",
        at: {
          part: "seat",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: seatWidth,
        depth: seatDepth,
        holds: {},
        surface: {
          type: "rectangle",
          width: seatWidth,
          depth: seatDepth,
          frame: {
            position: { x: 0, y: 0, z: scaled<Dimension>(-0.5, seatDepth) },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
      {
        id: "tip",
        surface: { type: "point" },
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    rig: {
      couplings: SIDES.map(({ side, brake }) => ({
        type: "sum" as const,
        id: `rear${side}Brake`,
        terms: [{ coordinate: { of: `rear${side}WheelSpin` }, factor: 1 }],
        range: { least: 0, most: 0 },
        while: [
          {
            coordinate: { of: brake },
            range: {
              least: scaled(lever.stop, quantity<Dimension>("brakeTravel")),
              most: quantity<Dimension>("brakeTravel"),
            },
          },
        ],
        at: "engaged" as const,
      })),
      // Both forks turn about an upright pin, so one goes left as the other goes right.
      symmetries: sidesAlike(
        [
          ["leftGrip", "rightGrip"],
          ["leftBrakeLever", "rightBrakeLever"],
          ["leftBrakeLeverPush", "rightBrakeLeverPush"],
          ["frontLeftSwivel", "frontRightSwivel"],
          ["frontLeftWheelSpin", "frontRightWheelSpin"],
          ["rearLeftWheelSpin", "rearRightWheelSpin"],
        ],
        "x",
        [{ of: "frontLeftSwivel" }, { of: "frontRightSwivel" }],
      ),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
