import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SCULPTING_STAND_UNITS } from "./SCULPTING_STAND_UNITS";

type Dimension = AutoMovieArchetypeSculptingStand.Dimension;

/** Authored run of the disc's edge that the turning fingers take, metres. */
const RIM: number = 0.1;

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
      limits: authoredLimits(SCULPTING_STAND_UNITS, {
        height: "The disc's top stands where the hands work.",
        discDiameter: "The work stands on the disc.",
        discThickness: "The fingers take the disc's edge.",
        columnDiameter: "The column carries the disc.",
        baseDiameter: "The base keeps the stand up.",
        baseThickness: "The base is a plate.",
        mass: "The stand weighs something.",
      }),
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
      ],
    },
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
        rides: null,
      },
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "disc", align: { y: "max" } },
      },
      {
        id: "rim",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "disc",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: discThickness,
        length: RIM,
      },
    ],
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
