import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SCULPTING_STAND_UNITS } from "./SCULPTING_STAND_UNITS";

type Dimension = AutoMovieArchetypeSculptingStand.Dimension;

/** The authored law of the lesser size whose author states none. */
const LAWS = {
  rimLength: scaled<Dimension>(2 / 7, { dimension: "discDiameter" }),
} as const;

/** A round base, a column and a disc that turns freely on it. */
export function createSculptingStandArchetype(
  params: AutoMovieArchetypeSculptingStand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSculptingStand.Affordance,
  Dimension
> {
  const { location, id, ...fixed } = params;
  const height = { dimension: "height" } as const;
  const discDiameter = { dimension: "discDiameter" } as const;
  const discThickness = { dimension: "discThickness" } as const;
  const baseThickness = { dimension: "baseThickness" } as const;
  return {
    type: "model",
    location,
    id: id ?? "sculptingStand",
    name: "sculpting stand",
    draw: {
      family: "sculptingStand",
      units: SCULPTING_STAND_UNITS,
      seed,
      fixed,
      laws: openLaws<Dimension>(fixed, LAWS),
      limits: {
        ...authoredLimits<Dimension>(SCULPTING_STAND_UNITS, {
          height: "The disc's top stands where the hands work.",
          discDiameter: "The work stands on the disc.",
          discThickness: "The fingers take the disc's edge.",
          columnDiameter: "The column carries the disc.",
          baseDiameter: "The base keeps the stand up.",
          baseThickness: "The base is a plate.",
          mass: "The stand weighs something.",
        }),
        ...statedLimits<Dimension>(fixed, SCULPTING_STAND_UNITS, {
          rimLength: "The fingers take a run of the disc's edge.",
        }),
      },
      constraints: [
        {
          terms: { height: 1, discThickness: -1, baseThickness: -1 },
          minimum: 0,
          reason: "The column rises between the base and the disc.",
        },
        {
          terms: { discDiameter: 1, columnDiameter: -1 },
          minimum: 0,
          reason: "The disc's edge lies clear of the column.",
        },
        {
          terms: { discDiameter: 1, rimLength: -1 },
          minimum: 0,
          reason: "The run for the fingers is no longer than the disc is wide.",
        },
      ],
    },
    relations: [{ type: "on", things: ["column"], of: "base" }],
    parts: [
      {
        id: "base",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, { dimension: "baseDiameter" }),
          height: baseThickness,
        },
        color: "#3f454b",
      },
      {
        id: "column",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, { dimension: "columnDiameter" }),
          height: difference<Dimension>(
            height,
            sum(discThickness, baseThickness),
          ),
        },
        color: "#5b6168",
      },
      {
        id: "disc",
        shape: {
          type: "cylinder",
          radius: scaled<Dimension>(0.5, discDiameter),
          height: discThickness,
        },
        color: "#a9784a",
        surface: "wood",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "column", align: { y: "min" } },
      },
      {
        parent: { part: "column", align: { y: "max" } },
        child: { part: "disc", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "turn",
        kind: "crank",
        at: { part: "column", align: { y: "max" } },
        carries: ["disc"],
        strength: FREE_AXLE,
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "top",
        kind: "stack-top",
        at: { part: "disc", align: { y: "max" } },
      },
      {
        id: "edge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "disc",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: discThickness,
        length: { dimension: "rimLength" },
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
