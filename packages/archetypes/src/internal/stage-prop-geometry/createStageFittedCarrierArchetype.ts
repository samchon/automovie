import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { STAGE_FITTED_CARRIER_LAWS } from "./STAGE_FITTED_CARRIER_LAWS";
import { STAGE_FITTED_CARRIER_REFERENCE } from "./STAGE_FITTED_CARRIER_REFERENCE";
import { STAGE_FITTED_CARRIER_UNITS } from "./STAGE_FITTED_CARRIER_UNITS";

type Dimension = AutoMovieArchetypeStageFittedCarrier.Dimension;

const dim = quantity<Dimension>;

/**
 * A flat channel on a closed base, as deep as the padded two-handed sword
 * reaches beyond its crossguard and one gap wider all round than its blade. The
 * blade's edges face `+Z` and `-Z`, so the narrow way is along X.
 */
export function createStageFittedCarrierArchetype(
  params: AutoMovieArchetypeStageFittedCarrier.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFittedCarrier.Affordance,
  AutoMovieArchetypeStageFittedCarrier.Dimension
> {
  const wall = dim("wall");
  const display = dim("display");
  const across = dim("openingDepth");
  const outer = {
    x: sum(across, scaled(2, wall)),
    z: sum(dim("opening"), scaled(2, wall)),
  };
  const channel = difference(dim("length"), wall);

  return {
    type: "model", id: params.id ?? "stageFittedCarrier", location: params.location,
    name: "fitted padded display carrier",
    draw: withReference<Dimension>(
      {
        family: "stageFittedCarrier",
        units: STAGE_FITTED_CARRIER_UNITS,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(STAGE_FITTED_CARRIER_UNITS, {
            display: "Authored length of the padded sword it holds.",
            mass: "Weigh the empty carrier.",
          }),
          ...statedLimits<Dimension>(
            params,
            STAGE_FITTED_CARRIER_UNITS,
            Object.fromEntries(
              Object.keys(STAGE_FITTED_CARRIER_LAWS).map((key) => [
                key,
                `The carrier has a ${key}.`,
              ]),
            ),
          ),
        },
        laws: openLaws<Dimension>(params, STAGE_FITTED_CARRIER_LAWS),
        constraints: [
          {
            terms: {
              display: 1,
              gap: 1,
              gripLength: -1,
              guardThickness: -1,
              length: -1,
              wall: 1,
            },
            minimum: 0,
            reason: "The seated sword's guard stays above the mouth.",
          },
          {
            terms: { opening: 1, bladeWidth: -1 },
            minimum: 0,
            reason: "The blade goes into the channel.",
          },
          {
            terms: { openingDepth: 1, bladeThickness: -1 },
            minimum: 0,
            reason: "The blade goes into the channel.",
          },
        ],
      },
      STAGE_FITTED_CARRIER_REFERENCE,
    ),
    parts: [
      {
        id: "base",
        color: "#49415c",
        shape: { type: "box", width: outer.x, height: wall, depth: outer.z },
      },
      ...(["left-wall", "right-wall"] as const).map(
        (id) =>
          ({
            id,
            color: "#756688",
            shape: { type: "box", width: wall, height: channel, depth: outer.z },
          }) as const,
      ),
      ...(["front-wall", "rear-wall"] as const).map(
        (id) =>
          ({
            id,
            color: "#8a789c",
            shape: {
              type: "box",
              width: across,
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
    sites: touching([
      {
        id: "mouth",
        kind: "socket",
        at: { part: "base", align: { y: "max" }, offset: { y: channel } },
      },
      ...(
        [
          ["opening", sum(channel, display)],
          ["seated", display],
        ] as const
      ).map(
        ([id, above]) =>
          ({
            id,
            kind: "socket",
            at: {
              part: "base",
              align: { y: "max" },
              offset: { y: sum(above, dim("gap")) },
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
          offset: { y: scaled(-0.5, outer.z) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "foam" },
  };
}
