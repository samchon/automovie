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
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { VACUUM_CLEANER_BUILD } from "./VACUUM_CLEANER_BUILD";
import { VACUUM_CLEANER_COLORS } from "./VACUUM_CLEANER_COLORS";
import { VACUUM_CLEANER_UNITS } from "./VACUUM_CLEANER_UNITS";

type Dimension = AutoMovieArchetypeVacuumCleaner.Dimension;
type Affordance = AutoMovieArchetypeVacuumCleaner.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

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
  const { location, id, build, colors: chosen, ...fixed } = params;
  const form = { ...VACUUM_CLEANER_BUILD, ...build };
  const colors = { ...VACUUM_CLEANER_COLORS, ...chosen };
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
  const inset = scaled(form.bevel, headHeight);
  const corner = scaled(form.corner, headHeight);
  const narrowed = difference<Dimension>(halfWidth, inset);
  const neck = scaled(scaled<never>(-1, form.neckBack), headDepth);
  const axis = sum<Dimension>(headHeight, wandRadius);
  const top = sum<Dimension>(axis, wandLength);
  const rear = difference<Dimension>(neck, reach);
  const crown = sum<Dimension>(top, reach);
  const wheelX = sum<Dimension>(
    halfWidth,
    scaled(sum<never>(0.5, form.wheelGap), wheelWidth),
  );
  const knuckle = scaled(scaled<never>(0.5, form.knuckle), wandDiameter);
  const canisterFoot = sum<Dimension>(
    headHeight,
    scaled(form.canisterLift, wandDiameter),
  );
  const wandFront = sum<Dimension>(neck, wandRadius);
  const triggerZ = difference<Dimension>(neck, scaled(form.triggerBack, reach));
  const under = difference<Dimension>(crown, radius);
  const housingFoot = difference<Dimension>(
    under,
    scaled(form.housingDrop, travel),
  );
  const housingTop = difference<Dimension>(crown, scaled(0.5, radius));
  const triggerFoot = difference<Dimension>(
    under,
    scaled(sum<never>(1, form.triggerHeight), travel),
  );
  const sideParts: Node<IAutoMovieModelElement>[] = SIDES.flatMap(
    ({ name, sign }): Node<IAutoMovieModelElement>[] => [
      {
        id: `wheel${name}`,
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: scaled(form.wheelEdge, wheelRadius),
              inner: scaled(form.wheelBore, wheelRadius),
            },
            {
              y: scaled(form.wheelBevel, wheelWidth),
              outer: wheelRadius,
              inner: scaled(form.wheelBore, wheelRadius),
            },
            {
              y: scaled(difference<never>(1, form.wheelBevel), wheelWidth),
              outer: wheelRadius,
              inner: scaled(form.wheelBore, wheelRadius),
            },
            {
              y: wheelWidth,
              outer: scaled(form.wheelEdge, wheelRadius),
              inner: scaled(form.wheelBore, wheelRadius),
            },
          ],
        },
        color: colors.dark,
        surface: "rubber",
      },
      {
        id: `axle${name}`,
        shape: {
          type: "strut",
          radius: scaled(form.axle, wheelRadius),
          from: {
            part: null,
            offset: {
              x: scaled(scaled<never>(form.axleRoot, sign), halfWidth),
              y: wheelRadius,
              z: neck,
            },
          },
          to: {
            part: null,
            offset: {
              x: scaled(
                sign,
                sum<Dimension>(halfWidth, scaled(sum<never>(1, form.wheelGap), wheelWidth)),
              ),
              y: wheelRadius,
              z: neck,
            },
          },
        },
        color: colors.metal,
        surface: "steel",
      },
      {
        id: `neck${name}`,
        shape: {
          type: "box",
          width: scaled(form.cheek, wandDiameter),
          height: wandDiameter,
          depth: wandDiameter,
        },
        color: colors.body,
        surface: "plastic",
      },
      {
        id: `triggerHousing${name}`,
        shape: {
          type: "box",
          width: scaled(form.housingWall, diameter),
          height: difference(housingTop, housingFoot),
          depth: scaled(form.housingLength, reach),
        },
        color: colors.dark,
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
            x: scaled(
              scaled<never>(sum<never>(scaled<never>(0.5, form.triggerWidth), form.triggerGap), sign),
              diameter,
            ),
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
          terms: {
            headWidth: 1,
            headHeight: scaled<never>(-2, sum<never>(form.bevel, form.corner)),
          },
          minimum: 0,
          reason: "The head's cut edges fit its width.",
        },
        {
          terms: {
            headDepth: difference<never>(0.5, form.neckBack),
            wandDiameter: -0.5,
            headHeight: scaled<never>(-1, form.bevel),
          },
          minimum: 0,
          reason: "The neck stands on the floor head.",
        },
        {
          terms: { headHeight: 1, wheelDiameter: scaled<never>(-0.5, sum<never>(1, form.axle)) },
          minimum: 0,
          reason: "The axle runs through the head.",
        },
        {
          terms: {
            wandLength: 1,
            canisterHeight: -1,
            wandDiameter: difference<never>(0.5, form.canisterLift),
          },
          minimum: 0,
          reason: "The canister hangs on the wand.",
        },
      ],
    },
    relations: [
      { type: "above", things: ["handle"] },
      { type: "apart", things: ["trigger"], from: ["handle"] },
    ],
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
            // The level top runs from the back's edge toward the front.
            chamferedSection<Dimension>(
              "xz",
              headHeight,
              narrowed,
              difference(
                scaled(scaled<never>(0.5, sum<never>(1, form.roofFront)), halfDepth),
                scaled(0.5, inset),
              ),
              corner,
              {
                x: 0,
                other: difference(
                  scaled(0.5, inset),
                  scaled(scaled<never>(0.5, difference<never>(1, form.roofFront)), halfDepth),
                ),
              },
            ),
          ],
        },
        color: colors.body,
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
        color: colors.dark,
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
        color: colors.metal,
        surface: "aluminium",
      },
      {
        id: "canister",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(form.canisterEdge, canisterRadius) },
            { y: scaled(form.canisterBevel, canisterHeight), outer: canisterRadius },
            { y: scaled(difference<never>(1, form.canisterBevel), canisterHeight), outer: canisterRadius },
            { y: canisterHeight, outer: scaled(form.canisterEdge, canisterRadius) },
          ],
        },
        color: colors.body,
        surface: "plastic",
      },
      {
        id: "canisterMount",
        shape: {
          type: "box",
          width: scaled(form.mountWidth, wandDiameter),
          height: scaled(form.mountHeight, canisterHeight),
          depth: sum(wandRadius, scaled(0.5, canisterRadius)),
        },
        color: colors.dark,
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
        color: colors.dark,
        surface: "plastic",
      },
      {
        id: "trigger",
        shape: {
          type: "box",
          width: scaled(form.triggerWidth, diameter),
          height: scaled(form.triggerHeight, travel),
          depth: scaled(form.triggerLength, reach),
        },
        color: colors.trigger,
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
    fits: [
      // Each rear wheel axle is rooted inside the floor head.
      {
        parts: ["floorHead", "axleLeft", "axleRight"],
        depth: scaled(difference<never>(1, form.axleRoot), halfWidth),
      },
      // The wand starts on the knuckle axis and carries the canister mount.
      { parts: ["knuckle", "wand", "canisterMount"], depth: wandRadius },
      // The canister mount seats half a radius into the canister.
      {
        parts: ["canister", "canisterMount"],
        depth: scaled(0.5, canisterRadius),
      },
      // The wand meets the closed loop handle at its corner.
      {
        parts: ["wand", "handle"],
        depth: { operator: "max", left: wandRadius, right: radius },
      },
      // The trigger housings seat into the handle's upper bar.
      {
        parts: ["handle", "triggerHousingLeft", "triggerHousingRight"],
        depth: scaled(0.5, radius),
      },
    ],
    joints: [
      {
        id: "wheelSpin",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: wheelX, y: wheelRadius, z: neck },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 360,
        reverse: 360,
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
        travel: form.lean,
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
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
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
        id: "powerTriggerPush",
        at: {
          part: "trigger",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: scaled(form.triggerLength, reach),
        depth: scaled(form.triggerWidth, diameter),
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            y: crown,
            z: difference(neck, scaled(0.5, reach)),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: diameter,
        length: difference(reach, diameter),
        rides: "neckHinge",
      },
      {
        id: "floorHead",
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
