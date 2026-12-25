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
  const { castor, leg, outer, inner, wheel, hook, hooks, legs } = stand;
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  // The legs run over the castors.
  const hub = castor + wheel.gap + leg / 2;
  const wire = wheel.fork / 2;
  const arm = wheel.width / 2 + wheel.gap / 2;
  // Out to the castors' axles, whose outer sides span the base's width.
  const axle = scaled<Dimension>(0.5, difference(quantity("width"), castor));
  const swivel = difference<Dimension>(axle, wheel.trail);
  const yoke = castor + wheel.gap / 2;
  const copies = (ids: readonly string[], count: number) =>
    Array.from({ length: count }, (_, index) =>
      ids.map((id) => `${id}-${index}`),
    ).flat();
  const metal = { color: colors.metal } as const;
  return {
    type: "model",
    id: params.id ?? "mobilityAid",
    location: params.location,
    name: "infusion stand",
    draw: drawMobilityAid("infusionStand", params, seed, [
      {
        terms: { height: 1 },
        minimum: stand.lowest,
        maximum: stand.highest,
        reason: "The inner tube slides between its lowest and highest height.",
      },
      {
        terms: { diameter: 1 },
        minimum: inner,
        reason: "The inner tube runs in the outer one.",
      },
      {
        terms: { mass: 1 },
        minimum: stand.base,
        reason: "The stand weighs more than its base alone.",
      },
    ]),
    // Pushed in as far as it goes, the tube still holds its hooks over the other.
    relations: [
      { type: "apart", things: copies(["hookArm"], hooks), from: ["outerTube"] },
    ],
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: leg / 2,
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: hub, z: axle } },
        },
        ...metal,
      },
      roundPart<Dimension>("castor", castor / 2, wheel.width, colors.castors, wire),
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
          to: { part: null, offset: { x: arm, y: castor / 2, z: axle } },
          round: true,
        },
        ...metal,
      },
      {
        id: "castorPin",
        shape: {
          type: "strut",
          radius: wire,
          from: { part: null, offset: { x: arm, y: castor / 2, z: axle } },
          to: {
            part: null,
            offset: { x: -wheel.width / 2, y: castor / 2, z: axle },
          },
        },
        ...metal,
      },
      roundPart<Dimension>(
        "outerTube",
        scaled(0.5, diameter),
        outer,
        colors.metal,
        inner / 2,
      ),
      roundPart<Dimension>(
        "innerTube",
        inner / 2,
        stand.lowest - hub,
        colors.metal,
      ),
      {
        id: "hookArm",
        shape: {
          type: "strut",
          radius: hook.wire / 2,
          from: { part: null, offset: { y: -hook.drop } },
          to: { part: null, offset: { y: -hook.drop, z: hook.reach } },
          round: true,
        },
        ...metal,
      },
      {
        id: "hookTip",
        shape: {
          type: "strut",
          radius: hook.wire / 2,
          from: { part: null, offset: { y: -hook.drop, z: hook.reach } },
          to: { part: null, offset: { z: hook.reach } },
        },
        ...metal,
      },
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
              offset: { y: castor / 2, z: axle },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            rollingRadius: castor / 2,
            carries: ["castor"],
            rides: "castorSwivel",
          },
        ],
      },
      {
        parts: HOOK,
        at: { part: null, offset: { y: height } },
        course: { type: "circle" },
        count: hooks,
        sites: touching([
          {
            id: "bagHook",
            // In the corner of the bent wire, on top of its arm.
            at: {
              part: null,
              offset: {
                y: hook.wire / 2 - hook.drop,
                z: hook.reach - hook.wire / 2,
              },
            },
            rides: "extension",
          },
        ]),
      },
    ],
    // The legs meet in the hub, each castor's fork is one bent wire, and the hooks run
    // out of the inner tube.
    fits: [
      { parts: ["leg", "outerTube", "innerTube"], depth: leg / 2 },
      { parts: ["leg", "castor", ...FORK], depth: wire },
      { parts: ["innerTube", "hookArm"], depth: inner / 2 },
      { parts: ["hookArm", "hookTip"], depth: hook.wire / 2 },
    ],
    connections: [
      placeAt<Dimension>(
        "castor",
        { y: castor / 2, z: axle },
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
        carries: ["innerTube", ...copies(HOOK, hooks)],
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
            y: -(hook.drop + stand.lowest - hub - outer) / 2,
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        rides: "extension",
        aperture: inner,
        length: stand.lowest - hub - outer - hook.drop,
      },
      {
        id: "hook",
        at: { part: "innerTube", align: { y: "max" } },
        rides: "extension",
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      // The maker weighs the base apart from the whole stand.
      shares: [
        { parts: copies(["leg", "castor", ...FORK], legs), mass: stand.base },
      ],
      material: "composite",
      acoustic: "metal",
    },
  };
}
