import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";
import { ROLLATOR_UNITS } from "./ROLLATOR_UNITS";

type Dimension = AutoMovieArchetypeWalker.RollatorDimension;

/** Lever squeeze and seat fold, degrees; authored, not measured. */
const BRAKE_TRAVEL = 15;
const SEAT_FOLD = 80;

/**
 * A four-wheeled rollator open toward the user at `-Z`, with a squeeze brake
 * lever under each grip and a seat that folds up about its rear edge.
 */
export function createRollatorArchetype(
  params: AutoMovieArchetypeWalker.IRollatorParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWalker.RollatorAffordance,
  Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const diameter = { dimension: "diameter" } as const;
  const wheelDiameter = { dimension: "wheelDiameter" } as const;
  const wheelWidth = { dimension: "wheelWidth" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const gripLength = { dimension: "gripLength" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const wheelRadius = mul(0.5, wheelDiameter);
  const x = sub(sub(mul(0.5, width), wheelWidth), radius);
  const frontZ = sub(mul(0.5, depth), wheelRadius);
  const backZ = sub(wheelRadius, mul(0.5, depth));
  const gripY = sub(height, radius);
  const leverY = sub(gripY, mul(2, diameter));
  const pivotZ = add(backZ, gripLength);
  const sides = [
    { side: "Left", sign: 1 },
    { side: "Right", sign: -1 },
  ] as const;
  const wheels = sides.flatMap(({ side, sign }) =>
    (["front", "rear"] as const).map((end) => ({
      id: `${end}${side}Wheel` as const,
      sign,
      z: end === "front" ? frontZ : backZ,
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "rollator",
    name: "rollator",
    draw: authoredDraw<Dimension>("rollator", ROLLATOR_UNITS, params, seed, [
      { terms: { height: 1, seatHeight: -1, diameter: -2 }, minimum: 0, reason: "The grips stand above the seat and the brake levers." },
      { terms: { seatHeight: 1, wheelDiameter: -1 }, minimum: 0, reason: "The wheels turn under the seat." },
      { terms: { depth: 1, wheelDiameter: -1, seatDepth: -1 }, minimum: 0, reason: "The seat fits between the axles." },
      { terms: { width: 1, wheelWidth: -2, diameter: -4 }, minimum: 0, reason: "The two side frames do not meet." },
    ]),
    stands: true,
    parts: [
      ...sides.flatMap(({ side, sign }) => [
        {
          id: `post${side}`,
          shape: {
            type: "strut" as const,
            radius,
            from: { part: null, offset: { x: mul(sign, x), y: wheelRadius, z: backZ } },
            to: { part: null, offset: { x: mul(sign, x), y: gripY, z: backZ } },
          },
          color: mobilityAidConstructionMetal,
        },
        {
          id: `fork${side}`,
          shape: {
            type: "strut" as const,
            radius,
            from: { part: null, offset: { x: mul(sign, x), y: wheelRadius, z: frontZ } },
            to: { part: null, offset: { x: mul(sign, x), y: seatHeight, z: backZ } },
          },
          color: mobilityAidConstructionMetal,
        },
        {
          id: `rail${side}`,
          shape: {
            type: "strut" as const,
            radius,
            from: { part: null, offset: { x: mul(sign, x), y: seatHeight, z: backZ } },
            to: { part: null, offset: { x: mul(sign, x), y: seatHeight, z: add(backZ, seatDepth) } },
          },
          color: mobilityAidConstructionMetal,
        },
        {
          id: side === "Left" ? "leftGrip" : "rightGrip",
          shape: {
            type: "strut" as const,
            radius: mul<Dimension>(0.65, diameter),
            from: { part: null, offset: { x: mul(sign, x), y: gripY, z: backZ } },
            to: { part: null, offset: { x: mul(sign, x), y: gripY, z: pivotZ } },
          },
          color: "#2c2f33",
        },
        boxPart<Dimension>(`lever${side}`, radius, radius, gripLength, "#c4432f"),
      ]),
      boxPart("seat", sub(mul(2, x), diameter), radius, seatDepth, "#26282c"),
      ...wheels.map(({ id, sign, z }) => ({
        id,
        shape: {
          type: "strut" as const,
          radius: wheelRadius,
          from: { part: null, offset: { x: mul<Dimension>(sign, add(x, radius)), y: wheelRadius, z } },
          to: { part: null, offset: { x: mul<Dimension>(sign, add(add(x, radius), wheelWidth)), y: wheelRadius, z } },
        },
        color: "#27272a",
      })),
    ],
    connections: [
      ...sides.map(({ side, sign }) =>
        placeAt<Dimension>(`lever${side}`, { x: mul(sign, x), y: leverY, z: pivotZ }, { z: "max" }),
      ),
      placeAt("seat", { y: add(seatHeight, mul(0.75, diameter)), z: backZ }, { z: "min" }),
    ],
    joints: [
      ...sides.map(({ side }) => ({
        id: side === "Left" ? ("leftBrakeLever" as const) : ("rightBrakeLever" as const),
        kind: "hinge" as const,
        at: {
          part: `lever${side}`,
          align: { z: "max" as const },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: BRAKE_TRAVEL,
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
        travel: SEAT_FOLD,
        carries: ["seat"],
        rides: null,
      },
      ...wheels.map(({ id }) => ({
        id: `${id}Spin` as const,
        kind: "crank" as const,
        at: {
          part: id,
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [id],
        rides: null,
      })),
    ],
    sites: [
      ...(["leftGrip", "rightGrip"] as const).map((id) => ({
        id,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: id,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: mul<Dimension>(1.3, diameter),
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
        width: sub(mul(2, x), diameter),
        depth: seatDepth,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
