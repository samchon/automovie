import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { INFUSION_STAND } from "./INFUSION_STAND";
import { INFUSION_STAND_COLORS } from "./INFUSION_STAND_COLORS";
import { drawMobilityAid } from "./drawMobilityAid";
import { infusionStandFits } from "./infusionStandFits";
import { infusionStandMeasures } from "./infusionStandMeasures";

type Dimension = AutoMovieArchetypeInfusionStand.Dimension;

/** What turns with a castor's fork, one of each under every leg. */
const FORK = ["castorYoke", "castorArm", "castorPin"] as const;

/** The two wires of one hook. */
const HOOK = ["hookArm", "hookTip"] as const;

/**
 * A mobile infusion stand: a weighted base of legs on castors that roll and
 * swivel, an outer tube to grip and an inner tube that slides in it between its
 * lowest and its highest height and carries the bag hooks.
 */
export function createInfusionStandArchetype(
  params: AutoMovieArchetypeInfusionStand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInfusionStand.Affordance,
  Dimension
> {
  const stand = { ...INFUSION_STAND, ...params.build };
  const colors = { ...INFUSION_STAND_COLORS, ...params.colors };
  const { outer, inner, wheel, hook, hooks, legs } = stand;
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const {
    hub, fork: wire, arm, axle, swivel, yoke, legRadius, wheelRadius, wheelHalf,
    bore, tube, hookRadius, hookY, hookZ, gripDrop, held,
  } = infusionStandMeasures<Dimension>(stand, quantity("width"));
  const metal = { color: colors.metal } as const;
  return {
    type: "model",
    id: params.id ?? "mobilityAid",
    location: params.location,
    name: "infusion stand",
    draw: drawMobilityAid("infusionStand", params, seed, [
      ...infusionStandFits(stand, held),
      {
        terms: { mass: 1 },
        minimum: stand.base,
        open: "minimum",
        reason: "The stand weighs more than its base alone.",
      },
    ]),
    groups: [{
      index: "hanger",
      count: { name: "hooks", value: hooks, least: 0, reason: "The crown takes a whole number of hooks." },
      atFirst: {
        parts: [
          {
            id: "hookArm",
            shape: {
              type: "strut",
              radius: hookRadius,
              from: { part: null, offset: { y: scaled<Dimension>(-1, hook.drop) } },
              to: { part: null, offset: { y: scaled<Dimension>(-1, hook.drop), z: hook.reach } },
              round: true,
            },
            ...metal,
          },
          {
            id: "hookTip",
            shape: {
              type: "strut",
              radius: hookRadius,
              from: { part: null, offset: { y: scaled<Dimension>(-1, hook.drop), z: hook.reach } },
              to: { part: null, offset: { z: hook.reach } },
            },
            ...metal,
          },
        ],
        repeats: [
          {
            parts: HOOK,
            at: { part: null, offset: { y: height } },
            course: { type: "circle" },
            count: hooks,
            sites: touching([
              {
                id: "bagHook",
                surface: { type: "point" },
                // In the corner of the bent wire, on top of its arm.
                at: {
                  part: null,
                  offset: {
                    y: hookY,
                    z: hookZ,
                  },
                },
                rides: "extension",
              },
            ]),
          },
        ],
        carries: { extension: HOOK },
        fits: [
          { parts: ["innerTube", "hookArm"], depth: bore },
          { parts: ["hookArm", "hookTip"], depth: hookRadius },
        ],
        relations: [{ type: "apart", things: ["hookArm"], from: ["outerTube"] }],
      },
    }],
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: legRadius,
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: hub, z: axle } },
        },
        ...metal,
      },
      roundPart<Dimension>("castor", wheelRadius, wheel.width, colors.castors, wire),
      {
        id: "castorYoke",
        shape: {
          type: "strut",
          radius: wire,
          from: { part: null, offset: { y: yoke, z: swivel } },
          to: { part: null, offset: { x: arm, y: yoke, z: swivel } },
          round: true,
        },
        ...metal,
      },
      {
        id: "castorArm",
        shape: {
          type: "strut",
          radius: wire,
          from: { part: null, offset: { x: arm, y: yoke, z: swivel } },
          to: { part: null, offset: { x: arm, y: wheelRadius, z: axle } },
          round: true,
        },
        ...metal,
      },
      {
        id: "castorPin",
        shape: {
          type: "strut",
          radius: wire,
          from: { part: null, offset: { x: arm, y: wheelRadius, z: axle } },
          to: {
            part: null,
            offset: { x: scaled(-1, wheelHalf), y: wheelRadius, z: axle },
          },
        },
        ...metal,
      },
      roundPart<Dimension>(
        "outerTube",
        scaled(0.5, diameter),
        outer,
        colors.metal,
        bore,
      ),
      roundPart<Dimension>(
        "innerTube",
        bore,
        tube,
        colors.metal,
      ),
    ],
    repeats: [
      {
        parts: ["leg", "castor", ...FORK],
        at: { part: null },
        course: { type: "circle" },
        count: legs,
        joints: [
          {
            id: "castorSwivel",
            kind: "hinge",
            endless: true,
            at: {
              part: null,
              offset: { y: yoke, z: swivel },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },

            carries: FORK,
            rides: null,
          },
          {
            id: "castorRoll",
            kind: "hinge",
            endless: true,
            at: {
              part: null,
              offset: { y: wheelRadius, z: axle },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            rollingRadius: wheelRadius,
            carries: ["castor"],
            rides: "castorSwivel",
          },
        ],
      },
    ],
    // The legs meet in the hub and each castor's fork is one bent wire.
    fits: [
      { parts: ["leg", "outerTube", "innerTube"], depth: legRadius },
      { parts: ["leg", "castor", ...FORK], depth: wire },
    ],
    connections: [
      placeAt<Dimension>(
        "castor",
        { y: wheelRadius, z: axle },
        { y: "center" },
        { z: 90 },
      ),
      placeAt<Dimension>("outerTube", { y: hub }),
      placeAt<Dimension>("innerTube", { y: height }, { y: "max" }),
    ],
    joints: [
      {
        id: "extension",
        kind: "slider",
        at: {
          part: "innerTube",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: difference<Dimension>(stand.highest, height),
        reverse: difference<Dimension>(height, stand.lowest),
        carries: ["innerTube"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "outerTube",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: diameter,
        length: outer,
      },
      {
        id: "tubeGrip",
        symmetry: "round",
        // What stands out of the outer tube under the hooks at the lowest height.
        at: {
          part: "innerTube",
          align: { y: "max" },
          offset: {
            y: scaled(-1, gripDrop),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        rides: "extension",
        aperture: inner,
        length: held,
      },
      {
        id: "hook",
        surface: { type: "point" },
        at: { part: "innerTube", align: { y: "max" } },
        rides: "extension",
      },
      {
        id: "tip",
        surface: { type: "point" },
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      // The maker weighs the base apart from the whole stand.
      shares: [
        { parts: ["leg", "castor", ...FORK], mass: stand.base },
      ],
      material: "composite",
      acoustic: "metal",
    },
  };
}
