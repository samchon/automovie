import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { VACUUM_CLEANER_UNITS } from "./VACUUM_CLEANER_UNITS";

type Dimension = AutoMovieArchetypeVacuumCleaner.Dimension;
type Affordance = AutoMovieArchetypeVacuumCleaner.Affordance;

const BODY: string = "#8c2f39";
const DARK: string = "#24272c";

/**
 * An upright vacuum cleaner: a floor head on two back wheels, and a wand with
 * its canister, loop handle and trigger that leans back on the neck hinge.
 */
export function createVacuumCleanerArchetype(
  params: AutoMovieArchetypeVacuumCleaner.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const headWidth = quantity<Dimension>("headWidth");
  const headDepth = quantity<Dimension>("headDepth");
  const headHeight = quantity<Dimension>("headHeight");
  const wheelRadius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const wandLength = quantity<Dimension>("wandLength");
  const wandRadius = scaled(0.5, quantity<Dimension>("wandDiameter"));
  const canisterHeight = quantity<Dimension>("canisterHeight");
  const reach = quantity<Dimension>("handleReach");
  const diameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, diameter);
  const travel = quantity<Dimension>("triggerTravel");
  const halfWidth = scaled(0.5, headWidth);
  const halfDepth = scaled(0.5, headDepth);
  const neck = scaled(-0.25, headDepth);
  const top = sum<Dimension>(headHeight, wandLength);
  const rear = difference<Dimension>(neck, reach);
  const crown = sum<Dimension>(top, reach);
  const wheelX = sum<Dimension>(halfWidth, scaled(0.5, wheelWidth));
  const triggerZ = difference<Dimension>(neck, scaled(0.25, reach));
  const under = difference<Dimension>(crown, radius);
  const slab = (
    y: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    front: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ) => [
    { x: scaled(-1, halfWidth), y, z: scaled(-1, halfDepth) },
    { x: halfWidth, y, z: scaled(-1, halfDepth) },
    { x: halfWidth, y, z: front },
    { x: scaled(-1, halfWidth), y, z: front },
  ];
  const wheel = (
    side: "left" | "right",
    sign: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: side === "left" ? "wheelLeft" : "wheelRight",
    shape: {
      type: "strut",
      radius: wheelRadius,
      from: {
        part: null,
        offset: {
          x: scaled(sign, halfWidth),
          y: wheelRadius,
          z: neck,
        },
      },
      to: {
        part: null,
        offset: {
          x: scaled(sign, sum<Dimension>(halfWidth, wheelWidth)),
          y: wheelRadius,
          z: neck,
        },
      },
    },
    color: DARK,
    surface: "rubber",
  });
  return {
    type: "model",
    location,
    id: id ?? "vacuumCleaner",
    name: "vacuumCleaner",
    draw: {
      family: "vacuumCleaner",
      units: VACUUM_CLEANER_UNITS,
      seed,
      fixed,
      limits: authoredLimits(VACUUM_CLEANER_UNITS, {
        headWidth: "The floor head has a positive width.",
        headDepth: "The floor head has a positive depth.",
        headHeight: "The floor head has a positive height.",
        wheelDiameter: "The wheels have a positive diameter.",
        wheelWidth: "The wheels have a positive width.",
        wandLength: "The wand rises from the neck.",
        wandDiameter: "The wand is a positive tube.",
        canisterDiameter: "The canister has a positive diameter.",
        canisterHeight: "The canister has a positive height.",
        handleReach: "The loop reaches behind the wand.",
        handleDiameter: "A hand closes round a positive bar.",
        triggerTravel: "The trigger is pulled a positive distance.",
        mass: "The cleaner has a positive mass.",
      }),
      constraints: [
        {
          terms: { wandLength: 1, canisterHeight: -1, wandDiameter: -1 },
          minimum: 0,
          reason: "The canister hangs on the wand.",
        },
        {
          terms: { handleReach: 1, handleDiameter: -1 },
          minimum: 0.1,
          reason: "A whole hand fits along the loop's top.",
        },
        {
          terms: { handleDiameter: 0.5, triggerTravel: -1 },
          minimum: 0,
          reason: "The trigger travels into the bar.",
        },
      ],
    },
    parts: [
      {
        id: "floorHead",
        shape: {
          type: "loft",
          outer: [
            slab(0, halfDepth),
            slab(headHeight, scaled(0.5, halfDepth)),
          ],
        },
        color: BODY,
        surface: "plastic",
      },
      wheel("left", 1),
      wheel("right", -1),
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: { part: null, offset: { y: headHeight, z: neck } },
          to: { part: null, offset: { y: top, z: neck } },
        },
        color: "#aeb4bb",
        surface: "aluminium",
      },
      {
        id: "canister",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("canisterDiameter")),
          height: canisterHeight,
        },
        color: BODY,
        surface: "plastic",
      },
      {
        id: "handle",
        shape: {
          type: "path",
          radius,
          round: true,
          points: [
            { x: 0, y: top, z: neck },
            { x: 0, y: top, z: rear },
            { x: 0, y: crown, z: rear },
            { x: 0, y: crown, z: neck },
            { x: 0, y: top, z: neck },
          ],
        },
        color: DARK,
        surface: "plastic",
      },
      {
        id: "trigger",
        shape: {
          type: "box",
          width: radius,
          height: scaled(2, travel),
          depth: scaled(0.25, reach),
        },
        color: "#d8d8da",
        surface: "plastic",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "floorHead", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(headHeight, scaled(2, wandRadius)), z: neck },
        },
        child: { part: "canister", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: under, z: triggerZ } },
        child: { part: "trigger", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "wheelSpin",
        kind: "wheel",
        at: {
          part: null,
          offset: { x: wheelX, y: wheelRadius, z: neck },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 360,
        carries: ["wheelLeft", "wheelRight"],
        rides: null,
      },
      {
        id: "neckHinge",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: headHeight, z: neck },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 70,
        carries: ["wand", "canister", "handle"],
        rides: null,
      },
      {
        id: "powerTrigger",
        kind: "trigger",
        at: {
          part: null,
          offset: { y: difference(under, scaled(2, travel)), z: triggerZ },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel,
        carries: ["trigger"],
        rides: "neckHinge",
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: crown,
            z: difference(neck, scaled(0.5, reach)),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: diameter,
        length: difference(reach, diameter),
        rides: "neckHinge",
      },
      {
        id: "floorHead",
        kind: "surface",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: headWidth,
        depth: headDepth,
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
