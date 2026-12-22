import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";
import { ROLLATOR_UNITS } from "./ROLLATOR_UNITS";

type Dimension = AutoMovieArchetypeWalker.RollatorDimension;

const RUBBER = "#27272a";
const GRIP = "#2c2f33";

/** Turns a round part's own `+Y` to the model's `+Z`. */
const FORWARD = { x: 90 } as const;

/** Each side of the frame, and the turn that lays a wheel's own `+Y` outward. */
const SIDES = [
  { side: "Left", grip: "leftGrip", brake: "leftBrakeLever", sign: 1, outward: { z: -90 } },
  { side: "Right", grip: "rightGrip", brake: "rightBrakeLever", sign: -1, outward: { z: 90 } },
] as const;

/**
 * A four-wheeled rollator with the user behind it at `-Z`: two side frames held
 * apart by a bar behind the seat and one under its front edge, a handle running
 * back from each rear post with a squeeze brake lever hung under its grip, and
 * a seat that lies on the side rails and folds up about its rear edge.
 */
export function createRollatorArchetype(
  params: AutoMovieArchetypeWalker.IRollatorParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWalker.RollatorAffordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const diameter = quantity<Dimension>("diameter");
  const wheelDiameter = quantity<Dimension>("wheelDiameter");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const seatHeight = quantity<Dimension>("seatHeight");
  const seatDepth = quantity<Dimension>("seatDepth");
  const gripLength = quantity<Dimension>("gripLength");
  const radius = scaled(0.5, diameter);
  const thin = scaled(0.3, diameter);
  const wheelRadius = scaled(0.5, wheelDiameter);
  // The wheels' inner faces, and the frame tubes a little inside them.
  const wheelX = difference(scaled(0.5, width), wheelWidth);
  const x = difference(wheelX, scaled(0.6, diameter));
  const frontZ = difference(scaled(0.5, depth), wheelRadius);
  const backZ = scaled(-1, frontZ);
  // A grip's top stands at the handle height.
  const gripY = difference(quantity<Dimension>("height"), scaled(0.65, diameter));
  const leverY = difference(gripY, scaled(2, diameter));
  const leverZ = difference(backZ, diameter);
  const gripEndZ = difference(difference(backZ, scaled(2, diameter)), gripLength);
  const seatZ = sum(backZ, diameter);
  const railZ = sum(seatZ, seatDepth);
  const seatWidth = scaled(2, x);
  const wheels = SIDES.flatMap(({ side, sign, outward }) =>
    (["front", "rear"] as const).map((end) => ({
      id: `${end}${side}Wheel` as const,
      sign,
      outward,
      z: end === "front" ? frontZ : backZ,
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "rollator",
    name: "rollator",
    draw: authoredDraw<Dimension>("rollator", ROLLATOR_UNITS, params, seed, [
      {
        terms: { height: 1, seatHeight: -1, diameter: -4 },
        minimum: 0,
        reason: "The grips stand above the seat and the brake levers.",
      },
      {
        terms: { seatHeight: 1, wheelDiameter: -1 },
        minimum: 0,
        reason: "The wheels turn under the seat.",
      },
      {
        terms: { depth: 1, wheelDiameter: -1, seatDepth: -1, diameter: -1 },
        minimum: 0,
        reason: "The seat fits between the axles.",
      },
      {
        terms: { width: 1, wheelWidth: -2, diameter: -2.2 },
        minimum: 0,
        reason: "The two side frames do not meet.",
      },
    ]),
    stands: true,
    parts: [
      ...SIDES.flatMap(({ side, grip, sign }) => {
        const at = scaled(sign, x);
        const metal = mobilityAidConstructionMetal;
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
            { x: at, y: wheelRadius, z: frontZ },
            { x: at, y: seatHeight, z: railZ },
            metal,
            false,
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
          roundPart<Dimension>(grip, scaled(0.65, diameter), gripLength, GRIP, radius),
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
              z: difference(difference(leverZ, diameter), scaled(0.8, gripLength)),
            },
            "#c4432f",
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
          mobilityAidConstructionMetal,
          false,
        ),
      ),
      bevelledBlock<Dimension>(
        "seat",
        { x: seatWidth, y: radius, z: seatDepth },
        scaled(0.1, diameter),
        "#26282c",
      ),
      ...wheels.flatMap(({ id, sign, z }) => [
        roundPart<Dimension>(id, wheelRadius, wheelWidth, RUBBER, scaled(0.8, wheelRadius)),
        roundPart<Dimension>(
          `${id}Rim`,
          scaled(0.8, wheelRadius),
          scaled(0.5, wheelWidth),
          "#b9bcc2",
          thin,
        ),
        rodPart<Dimension>(
          `${id}Axle`,
          thin,
          { x: scaled(sign, x), y: wheelRadius, z },
          { x: scaled(sign, sum(wheelX, scaled(0.8, wheelWidth))), y: wheelRadius, z },
          mobilityAidConstructionMetal,
          false,
        ),
      ]),
    ],
    connections: [
      ...SIDES.map(({ grip, sign }) =>
        placeAt<Dimension>(
          grip,
          { x: scaled(sign, x), y: gripY, z: gripEndZ },
          undefined,
          FORWARD,
        ),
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
            x: scaled(sign, sum(wheelX, scaled(0.25, wheelWidth))),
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
      ...wheels.map(({ id }) => ({
        id: `${id}Spin` as const,
        kind: "crank" as const,
        at: {
          part: id,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [id, `${id}Rim`],
        rides: null,
      })),
    ],
    sites: [
      ...SIDES.map(({ grip }) => ({
        id: grip,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: grip,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: scaled<Dimension>(1.3, diameter),
        length: gripLength,
      })),
      {
        id: "seat",
        kind: "surface",
        at: {
          part: "seat",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: seatWidth,
        depth: seatDepth,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
