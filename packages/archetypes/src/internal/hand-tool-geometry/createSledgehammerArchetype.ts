import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_HANDLE_WEIGHT } from "./SLEDGEHAMMER_HANDLE_WEIGHT";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

type Dimension = AutoMovieArchetypeSledgehammer.Dimension;

/** The height of the head, above which the handle stands, metres. */
const EYE: number = 0.08;

function limit(
  unit: "m" | "kg",
  minimum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    minimum,
    maximum: null,
    open: "minimum",
    required: true,
    unit,
    source,
  };
}

/**
 * A sledgehammer or a pickaxe standing on its head, the handle up `+Y` and the
 * striking end toward `+Z`.
 */
export function createSledgehammerArchetype(
  params: AutoMovieArchetypeSledgehammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSledgehammer.Affordance,
  Dimension
> {
  const kind: AutoMovieArchetypeSledgehammer.Kind =
    params.kind ?? "sledgehammer";
  const pick: boolean = kind === "pickaxe";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: pick ? "a pickaxe" : "a sledgehammer",
    draw: {
      family: "sledgehammer",
      units: SLEDGEHAMMER_UNITS,
      seed,
      fixed: params,
      limits: {
        length: limit(
          "m",
          EYE,
          "Supply overall tool length above the head in metres.",
        ),
        headMass: limit("kg", 0, "Supply striking head mass in kilograms."),
        mass: limit("kg", 0, "Supply complete tool mass in kilograms."),
      },
      choices: {
        kind: {
          value: kind,
          options: {
            sledgehammer: {
              limits: {
                head: limit(
                  "m",
                  0,
                  "Supply sledgehammer head length along Z in metres.",
                ),
              },
            },
            pickaxe: {},
          },
        },
      },
      constraints: [
        {
          terms: { mass: 1, headMass: -1, length: -SLEDGEHAMMER_HANDLE_WEIGHT },
          minimum: -SLEDGEHAMMER_HANDLE_WEIGHT * EYE,
          reason: "the whole weighs at least its head and its hickory handle",
        },
      ],
    },
    parts: [
      {
        id: "head",
        shape: pick
          ? { type: "box", width: 0.04, height: EYE, depth: 0.56 }
          : {
              type: "box",
              width: 0.08,
              height: EYE,
              depth: { dimension: "head" },
            },
        color: "#5c6066",
        mass: { dimension: "headMass" },
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: SLEDGEHAMMER_HANDLE_RADIUS,
          // Up from the head's eye to the overall length.
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: { dimension: "length" } } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        width: pick ? 0.02 : 0.08,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: 2 * SLEDGEHAMMER_HANDLE_RADIUS,
        // The handle the hands hold, above the head.
        length: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "handle", align: { y: "max" } },
          ],
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
