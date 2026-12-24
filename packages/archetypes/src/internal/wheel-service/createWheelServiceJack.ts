import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { createWheelServiceHub } from "./createWheelServiceHub";
import { WHEEL_SERVICE_COLORS } from "./WHEEL_SERVICE_COLORS";
import { declareWheelServicePart } from "./declareWheelServicePart";

type Affordance = AutoMovieArchetypeWheelService.JackAffordance;
type Dimension = AutoMovieArchetypeWheelService.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
type Connection = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelConnection,
  Dimension
>;

type Paint = Readonly<{ color: string; surface: "steel" }>;

/**
 * A rack in a square guide, raised by a crank on its pinion. The hub it lifts
 * stands on the same floor only to be measured from.
 */
export function createWheelServiceJack(
  params: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const paint = { ...WHEEL_SERVICE_COLORS, ...params.colors };
  const HOUSING: Paint = { color: paint.jackHousing, surface: "steel" };
  const STEEL: Paint = { color: paint.jackSteel, surface: "steel" };
  const guideOpening = quantity("guideOpening");
  const guideWall = quantity("guideWall");
  const guideHeight = quantity("guideHeight");
  const saddleWidth = quantity("saddleWidth");
  const shaftHeight = quantity("shaftHeight");
  const crankReach = quantity("crankReach");
  const crankGripRadius = quantity("crankGripRadius");
  const crankGripLength = quantity("crankGripLength");
  const jackRise = quantity("jackRise");
  const jackLift = quantity("jackLift");
  const halfOpening = scaled(0.5, guideOpening);
  const guideFace = sum(halfOpening, guideWall);
  const box = (
    id: string,
    width: Value,
    height: Value,
    depth: Value,
    look: Paint,
  ): Part => ({ id, shape: { type: "box", width, height, depth }, ...look });
  const guides = ([-1, 1] as const).flatMap(
    (side): readonly (readonly [Part, Connection])[] => [
      [
        box(
          `guide-x-${side}`,
          guideWall,
          guideHeight,
          scaled(2, guideFace),
          HOUSING,
        ),
        {
          parent: {
            part: "base",
            align: { y: "max" },
            offset: { x: scaled(side, halfOpening) },
          },
          child: {
            part: `guide-x-${side}`,
            align: { x: side > 0 ? "min" : "max", y: "min" },
          },
        },
      ],
      [
        box(
          `guide-z-${side}`,
          guideOpening,
          guideHeight,
          guideWall,
          HOUSING,
        ),
        {
          parent: {
            part: "base",
            align: { y: "max" },
            offset: { z: scaled(side, halfOpening) },
          },
          child: {
            part: `guide-z-${side}`,
            align: { y: "min", z: side > 0 ? "min" : "max" },
          },
        },
      ],
    ],
  );
  const { location, mass, sizes } = params;
  return declareWheelServicePart<Affordance>(params, {
    family: "serviceJack",
    name: "rack jack",
    material: "steel",
    rests: "steel",
    dimensions: [
      "jackRise",
      "jackLift",
      "baseWidth",
      "baseThickness",
      "baseDepth",
      "guideHeight",
      "guideOpening",
      "guideWall",
      "rackWidth",
      "rackFoot",
      "saddleWidth",
      "saddleThickness",
      "shaftHeight",
      "shaftRadius",
      "shaftLength",
      "crankReach",
      "crankArmRadius",
      "crankGripRadius",
      "crankGripLength",
    ],
    constraints: [
      {
        terms: { guideOpening: 1, rackWidth: -1 },
        minimum: 0,
        reason: "The rack slides in its guide.",
      },
      {
        terms: { rackFoot: 1, baseThickness: -1 },
        minimum: 0,
        reason: "The lowered rack stands above the base.",
      },
      {
        terms: { shaftHeight: 1, baseThickness: -1, shaftRadius: -1 },
        minimum: 0,
        reason: "The crank's shaft leaves the guide above the base.",
      },
      {
        terms: {
          baseThickness: 1,
          guideHeight: 1,
          shaftHeight: -1,
          shaftRadius: -1,
        },
        minimum: 0,
        reason: "The crank's shaft leaves the guide below its top.",
      },
      {
        terms: { baseWidth: 1, guideOpening: -1, guideWall: -2 },
        minimum: 0,
        reason: "The guide stands on the base's width.",
      },
      {
        terms: { baseDepth: 1, guideOpening: -1, guideWall: -2 },
        minimum: 0,
        reason: "The guide stands on the base's depth.",
      },
      {
        terms: { saddleWidth: 1, rackWidth: -1 },
        minimum: 0,
        reason: "The saddle caps the rack.",
      },
      {
        terms: { guideHeight: 1, baseThickness: 1, rackFoot: -1, jackLift: -1 },
        minimum: 0.01,
        reason: "The raised rack's foot stays in its guide.",
      },
    ],
    parts: [
      {
        id: "hub",
        envelope: true,
        shape: {
          type: "assembly",
          // Only its lift point is read, so the mass handed to it weighs nothing.
          model: createWheelServiceHub({ location, mass, sizes }),
        },
      },
      box(
        "base",
        quantity("baseWidth"),
        quantity("baseThickness"),
        quantity("baseDepth"),
        HOUSING,
      ),
      ...guides.map(([part]) => part),
      box(
        "saddle",
        saddleWidth,
        quantity("saddleThickness"),
        saddleWidth,
        STEEL,
      ),
      {
        id: "rack",
        shape: {
          type: "strut",
          section: {
            width: quantity("rackWidth"),
            depth: quantity("rackWidth"),
          },
          from: { part: null, offset: { y: quantity("rackFoot") } },
          to: { part: "saddle", align: { y: "min" } },
        },
        ...STEEL,
      },
      {
        id: "pinion-shaft",
        shape: {
          type: "strut",
          radius: quantity("shaftRadius"),
          from: { part: null, offset: { y: shaftHeight, z: guideFace } },
          to: {
            part: null,
            offset: {
              y: shaftHeight,
              z: sum(guideFace, quantity("shaftLength")),
            },
          },
        },
        ...STEEL,
      },
      {
        id: "crank-arm",
        shape: {
          type: "strut",
          radius: quantity("crankArmRadius"),
          from: { part: "pinion-shaft", align: { y: "max" } },
          to: {
            part: "pinion-shaft",
            align: { y: "max" },
            axes: "model",
            offset: { x: crankReach },
          },
        },
        ...STEEL,
      },
      {
        id: "crank-grip",
        shape: {
          type: "strut",
          radius: crankGripRadius,
          from: { part: "crank-arm", align: { y: "max" } },
          to: {
            part: "crank-arm",
            align: { y: "max" },
            axes: "model",
            offset: { z: crankGripLength },
          },
        },
        color: paint.crankGrip,
        surface: "rubber",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...guides.map(([, connection]) => connection),
      {
        // Its top bears on the hub's lift point, straight up from the floor.
        parent: {
          part: null,
          cast: {
            from: { part: null },
            stop: { plane: { part: "hub", contact: "liftPoint" } },
          },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "saddle", align: { y: "max" } },
      },
      { parent: { part: null }, child: { part: "hub" } },
    ],
    joints: [
      {
        id: "turn",
        kind: "crank",
        at: {
          part: "pinion-shaft",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["pinion-shaft", "crank-arm", "crank-grip"],
        rides: null,
        travel: scaled(360, { operator: "/", left: jackLift, right: jackRise }),
        radius: crankReach,
      },
      {
        // One turn of the pinion raises the rack by its pitch circumference.
        id: "lift",
        kind: "slider",
        at: {
          part: "rack",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["rack", "saddle"],
        rides: null,
        travel: jackLift,
        follows: { type: "ratio", id: "turn", ratio: scaled(1 / 360, jackRise) },
      },
    ],
    sites: touching([
      {
        id: "handle",
        kind: "handle",
        at: {
          part: "crank-grip",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        symmetry: "round",
        aperture: scaled(2, crankGripRadius),
        length: crankGripLength,
      },
      {
        id: "saddle",
        kind: "surface",
        at: { part: "saddle", align: { y: "max" } },
        width: saddleWidth,
        depth: saddleWidth,
      },
    ]),
  });
}
