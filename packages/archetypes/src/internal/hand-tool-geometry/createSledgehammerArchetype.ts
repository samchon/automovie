import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { SLEDGEHAMMER_HANDLE_DENSITY } from "./SLEDGEHAMMER_HANDLE_DENSITY";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

type Dimension = AutoMovieArchetypeSledgehammer.Dimension;

/** The height of the head, above which the handle stands, metres. */
const EYE: number = 0.08;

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
  const { kind } = params;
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
        length: {
          ...authoredLimit<Dimension>(
            "m",
            "The tool's overall length, its handle standing out of the head.",
          ),
          minimum: EYE,
        },
        headMass: authoredLimit("kg", "The striking head's mass."),
        mass: authoredLimit("kg", "The whole tool's mass."),
      },
      choices: {
        kind: {
          value: kind,
          options: {
            sledgehammer: {
              limits: {
                head: authoredLimit("m", "The head's length along Z."),
              },
            },
            pickaxe: {},
          },
        },
      },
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
        leastDensity: SLEDGEHAMMER_HANDLE_DENSITY,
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
