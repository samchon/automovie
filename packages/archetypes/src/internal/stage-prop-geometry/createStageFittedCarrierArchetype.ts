import { STAGE_BLADE_LENGTH } from "./STAGE_BLADE_LENGTH";
import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { STAGE_BLADE_GUARD_DEPTH } from "./STAGE_BLADE_GUARD_DEPTH";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";
import { STAGE_FITTED_CARRIER_GAP } from "./STAGE_FITTED_CARRIER_GAP";
import { STAGE_FITTED_CARRIER_WALL } from "./STAGE_FITTED_CARRIER_WALL";

/**
 * A square channel on a closed base, as deep as the padded two-handed sword
 * reaches beyond its crossguard and one gap wider all round than its end cap.
 */
export function createStageFittedCarrierArchetype(
  params: AutoMovieArchetypeStageFittedCarrier.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFittedCarrier.Affordance,
  AutoMovieArchetypeStageFittedCarrier.Dimension
> {
  const { display } = params;
  const { grip, cap } = STAGE_BLADE_PROFILES.longsword;
  const wall: number = STAGE_FITTED_CARRIER_WALL;
  const channel: number = (1 - grip - STAGE_BLADE_GUARD_DEPTH) * display;
  const opening: number = 2 * (cap * display + STAGE_FITTED_CARRIER_GAP);
  const outer: number = opening + 2 * wall;

  return {
    type: "model", id: params.id ?? "stageFittedCarrier", location: params.location,
    name: "fitted padded display carrier",
    draw: {
      family: "stageFittedCarrier",
      units: { display: "m", length: "m", opening: "m", mass: "kg" },
      fixed: { display, mass: params.mass },
      limits: {
        display: { ...STAGE_BLADE_LENGTH, required: true },
        mass: { unit: "kg", minimum: 0, maximum: null, open: "minimum", required: true,
          source: "Weigh the empty carrier." },
      },
      laws: {
        length: { operator: "+", left: wall, right: {
          operator: "*", left: 1 - grip - STAGE_BLADE_GUARD_DEPTH, right: { dimension: "display" },
        } },
        opening: { operator: "+", left: 2 * STAGE_FITTED_CARRIER_GAP, right: {
          operator: "*", left: 2 * cap, right: { dimension: "display" },
        } },
      },
    },
    parts: [
      {
        id: "base",
        color: "#49415c",
        shape: { type: "box", width: outer, height: wall, depth: outer },
      },
      ...(["left-wall", "right-wall"] as const).map(
        (id) =>
          ({
            type: "model", id: params.id ?? "stageFittedCarrier", location: params.location,
            color: "#756688",
            shape: { type: "box", width: wall, height: channel, depth: outer },
          }) as const,
      ),
      ...(["front-wall", "rear-wall"] as const).map(
        (id) =>
          ({
            type: "model", id: params.id ?? "stageFittedCarrier", location: params.location,
            color: "#8a789c",
            shape: {
              type: "box",
              width: opening,
              height: channel,
              depth: wall,
            },
          }) as const,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      ...(
        [
          ["left-wall", { x: "max" }],
          ["right-wall", { x: "min" }],
          ["front-wall", { z: "max" }],
          ["rear-wall", { z: "min" }],
        ] as const
      ).map(
        ([part, edge]) =>
          ({
            parent: { part: "base", align: { ...edge, y: "max" } },
            child: { part, align: { ...edge, y: "min" } },
          }) as const,
      ),
    ],
    sites: [
      {
        id: "mouth",
        kind: "socket",
        at: { part: "base", align: { y: "max" }, offset: { y: channel } },
      },
      ...(
        [
          ["opening", channel + display],
          ["seated", display],
        ] as const
      ).map(
        ([id, above]) =>
          ({
            type: "model", id: params.id ?? "stageFittedCarrier", location: params.location,
            kind: "socket",
            at: {
              part: "base",
              align: { y: "max" },
              offset: { y: above + STAGE_FITTED_CARRIER_GAP },
              facing: { out: { x: 0, y: -1, z: 0 } },
            },
          }) as const,
      ),
      {
        id: "belt",
        kind: "hook",
        at: {
          part: "right-wall",
          align: { x: "min", y: "max" },
          offset: { y: -0.5 * outer },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "foam" },
  };
}
