import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { VACUUM_CLEANER_UNITS } from "./VACUUM_CLEANER_UNITS";

type Dimension = AutoMovieArchetypeVacuumCleaner.Dimension;
type Affordance = AutoMovieArchetypeVacuumCleaner.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const BODY: string = "#8c2f39";
const DARK: string = "#24272c";
const SIDES: readonly { readonly name: "Left" | "Right"; readonly sign: 1 | -1 }[] =
  [
    { name: "Left", sign: 1 },
    { name: "Right", sign: -1 },
  ];

/**
 * An upright vacuum cleaner: a floor head on two back wheels, and a wand with
 * its canister, loop handle and trigger that leans back on the neck hinge. The
 * hinge stands over the head between two cheeks, and the canister hangs in
 * front of the wand, so nothing meets the head when the wand leans.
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
  const wandDiameter = quantity<Dimension>("wandDiameter");
  const wandRadius = scaled(0.5, wandDiameter);
  const canisterRadius = scaled(0.5, quantity<Dimension>("canisterDiameter"));
  const canisterHeight = quantity<Dimension>("canisterHeight");
  const reach = quantity<Dimension>("handleReach");
  const diameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, diameter);
  const travel = quantity<Dimension>("triggerTravel");
  const halfWidth = scaled(0.5, headWidth);
  const halfDepth = scaled(0.5, headDepth);
  const inset = scaled(0.1, headHeight);
  const corner = scaled(0.15, headHeight);
  const narrowed = difference<Dimension>(halfWidth, inset);
  const neck = scaled(-0.25, headDepth);
  const axis = sum<Dimension>(headHeight, wandRadius);
  const top = sum<Dimension>(axis, wandLength);
  const rear = difference<Dimension>(neck, reach);
  const crown = sum<Dimension>(top, reach);
  const wheelX = sum<Dimension>(halfWidth, scaled(0.6, wheelWidth));
  const knuckle = scaled(0.6, wandDiameter);
  const canisterFoot = sum<Dimension>(headHeight, scaled(2, wandDiameter));
  const wandFront = sum<Dimension>(neck, wandRadius);
  const triggerZ = difference<Dimension>(neck, scaled(0.25, reach));
  const under = difference<Dimension>(crown, radius);
  const housingFoot = difference<Dimension>(under, scaled(2, travel));
  const housingTop = difference<Dimension>(crown, scaled(0.5, radius));
  const triggerFoot = difference<Dimension>(under, scaled(3, travel));
  const sideParts: Node<IAutoMovieModelElement>[] = SIDES.flatMap(
    ({ name, sign }): Node<IAutoMovieModelElement>[] => [
      {
        id: `wheel${name}`,
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            {
              y: 0,
              outer: scaled(0.9, wheelRadius),
              inner: scaled(0.25, wheelRadius),
            },
            {
              y: scaled(0.1, wheelWidth),
              outer: wheelRadius,
              inner: scaled(0.25, wheelRadius),
            },
            {
              y: scaled(0.9, wheelWidth),
              outer: wheelRadius,
              inner: scaled(0.25, wheelRadius),
            },
            {
              y: wheelWidth,
              outer: scaled(0.9, wheelRadius),
              inner: scaled(0.25, wheelRadius),
            },
          ],
        },
        color: DARK,
        surface: "rubber",
      },
      {
        id: `axle${name}`,
        shape: {
          type: "strut",
          radius: scaled(0.2, wheelRadius),
          from: {
            part: null,
            offset: {
              x: scaled(0.8 * sign, halfWidth),
              y: wheelRadius,
              z: neck,
            },
          },
          to: {
            part: null,
            offset: {
              x: scaled(sign, sum<Dimension>(halfWidth, scaled(1.1, wheelWidth))),
              y: wheelRadius,
              z: neck,
            },
          },
        },
        color: "#aeb4bb",
        surface: "steel",
      },
      {
        id: `neck${name}`,
        shape: {
          type: "box",
          width: scaled(0.5, wandDiameter),
          height: wandDiameter,
          depth: wandDiameter,
        },
        color: BODY,
        surface: "plastic",
      },
      {
        id: `triggerHousing${name}`,
        shape: {
          type: "box",
          width: scaled(0.1, diameter),
          height: difference(housingTop, housingFoot),
          depth: scaled(0.3, reach),
        },
        color: DARK,
        surface: "plastic",
      },
    ],
  );
  const sideConnections: Node<IAutoMovieModelConnection>[] = SIDES.flatMap(
    ({ name, sign }): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, wheelX), y: wheelRadius, z: neck },
          turn: { z: -90 },
        },
        child: { part: `wheel${name}`, align: { y: "center" } },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, knuckle), y: headHeight, z: neck },
        },
        child: {
          part: `neck${name}`,
          align: { x: sign === 1 ? "min" : "max", y: "min" },
        },
      },
      {
        parent: {
          part: null,
          offset: {
            x: scaled(0.27 * sign, diameter),
            y: housingFoot,
            z: triggerZ,
          },
        },
        child: {
          part: `triggerHousing${name}`,
          align: { x: sign === 1 ? "min" : "max", y: "min" },
        },
      },
    ],
  );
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
          terms: { headWidth: 1, headHeight: -1 },
          minimum: 0,
          reason: "The floor head is wider than it is tall.",
        },
        {
          terms: { headDepth: 0.25, wandDiameter: -0.5, headHeight: -0.1 },
          minimum: 0,
          reason: "The neck stands on the floor head.",
        },
        {
          terms: { headHeight: 1, wheelDiameter: -0.6 },
          minimum: 0,
          reason: "The axle runs through the head.",
        },
        {
          terms: { wandLength: 1, canisterHeight: -1, wandDiameter: -1.5 },
          minimum: 0,
          reason: "The canister hangs on the wand.",
        },
        {
          terms: { wandLength: 1, handleReach: -3 },
          minimum: 0,
          reason: "The leaned handle stays above the floor.",
        },
        {
          terms: { handleReach: 1, handleDiameter: -1 },
          minimum: 0.1,
          reason: "A whole hand fits along the loop's top.",
        },
        {
          terms: { handleReach: 1, handleDiameter: -1, triggerTravel: -3 },
          minimum: 0.035,
          reason: "Fingers pass under the trigger.",
        },
      ],
    },
    parts: [
      {
        id: "floorHead",
        shape: {
          type: "loft",
          outer: [
            chamferedSection<Dimension>(
              "xz",
              0,
              narrowed,
              difference(halfDepth, inset),
              corner,
            ),
            chamferedSection<Dimension>(
              "xz",
              inset,
              halfWidth,
              halfDepth,
              corner,
            ),
            chamferedSection<Dimension>(
              "xz",
              scaled(0.5, headHeight),
              halfWidth,
              halfDepth,
              corner,
            ),
            // The top runs from the back's edge to half way to the front.
            chamferedSection<Dimension>(
              "xz",
              headHeight,
              narrowed,
              difference(scaled(0.75, halfDepth), scaled(0.5, inset)),
              corner,
              {
                x: 0,
                other: difference(scaled(0.5, inset), scaled(0.25, halfDepth)),
              },
            ),
          ],
        },
        color: BODY,
        surface: "plastic",
      },
      ...sideParts,
      {
        id: "knuckle",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: {
            part: null,
            offset: { x: scaled(-1, knuckle), y: axis, z: neck },
          },
          to: { part: null, offset: { x: knuckle, y: axis, z: neck } },
        },
        color: DARK,
        surface: "plastic",
      },
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: { part: null, offset: { y: axis, z: neck } },
          to: { part: null, offset: { y: top, z: neck } },
        },
        color: "#aeb4bb",
        surface: "aluminium",
      },
      {
        id: "canister",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.9, canisterRadius) },
            { y: scaled(0.05, canisterHeight), outer: canisterRadius },
            { y: scaled(0.95, canisterHeight), outer: canisterRadius },
            { y: canisterHeight, outer: scaled(0.9, canisterRadius) },
          ],
        },
        color: BODY,
        surface: "plastic",
      },
      {
        id: "canisterMount",
        shape: {
          type: "box",
          width: scaled(0.8, wandDiameter),
          height: scaled(0.5, canisterHeight),
          depth: sum(wandRadius, scaled(0.5, canisterRadius)),
        },
        color: DARK,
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
      ...sideConnections,
      {
        parent: {
          part: null,
          offset: { y: canisterFoot, z: sum(wandFront, canisterRadius) },
        },
        child: { part: "canister", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: {
            y: sum(canisterFoot, scaled(0.5, canisterHeight)),
            z: neck,
          },
        },
        child: {
          part: "canisterMount",
          align: { y: "center", z: "min" },
        },
      },
      {
        parent: { part: null, offset: { y: triggerFoot, z: triggerZ } },
        child: { part: "trigger", align: { y: "min" } },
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
        rollingRadius: wheelRadius,
        strength: FREE_AXLE,
        carries: ["wheelLeft", "wheelRight"],
        rides: null,
      },
      {
        id: "neckHinge",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: axis, z: neck },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: 70,
        carries: [
          "knuckle",
          "wand",
          "canister",
          "canisterMount",
          "handle",
          "triggerHousingLeft",
          "triggerHousingRight",
        ],
        rides: null,
      },
      {
        id: "powerTrigger",
        kind: "trigger",
        at: {
          part: null,
          offset: { y: triggerFoot, z: triggerZ },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel,
        carries: ["trigger"],
        rides: "neckHinge",
      },
    ],
    sites: touching([
      {
        id: "powerTriggerPad",
        kind: "surface",
        at: {
          part: "trigger",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: scaled(0.25, reach),
        depth: radius,
      },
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
        width: difference(headWidth, scaled(2, inset)),
        depth: difference(headDepth, scaled(2, inset)),
        rides: null,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
