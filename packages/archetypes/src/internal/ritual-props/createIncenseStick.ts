import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RITUAL_PROPS_BANDS } from "./RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_OPTIONS } from "./RITUAL_PROPS_OPTIONS";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeRitualProps.Affordance;
type Dimension = AutoMovieArchetypeRitualProps.Dimension;

/**
 * A stick of incense along `+Y`: a bamboo core, a scented coating above the
 * bare end and the glowing ember at the top.
 */
export function createIncenseStick(
  params: AutoMovieArchetypeRitualProps.IIncenseStickParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const core = { dimension: "coreDiameter" } as const;
  const coated = { dimension: "coatedDiameter" } as const;
  const bare = { dimension: "bareLength" } as const;
  const mass = { dimension: "mass" } as const;
  const coreRadius = mul(0.5, core);
  const coatedRadius = mul(0.5, coated);

  return {
    type: "model",
    location,
    id: id ?? "incenseStick",
    name: "incense stick",
    draw: {
      family: "ritualProps",
      units: RITUAL_PROPS_UNITS,
      seed,
      fixed,
      bands: RITUAL_PROPS_BANDS.incenseStick,
      choices: {
        kind: { value: "incenseStick", options: RITUAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { length: 1, bareLength: -1 },
          minimum: 0,
          reason: "The bare end is part of the stick.",
        },
        {
          terms: { coatedDiameter: 1, coreDiameter: -1 },
          minimum: 0,
          reason: "The coating wraps the core.",
        },
      ],
    },
    parts: [
      {
        id: "core",
        shape: {
          type: "tube",
          segments: 8,
          stations: [
            { y: 0, outer: coreRadius },
            { y: length, outer: coreRadius },
          ],
        },
        color: "#c9a066",
      },
      {
        id: "coating",
        shape: {
          type: "tube",
          segments: 8,
          stations: [
            { y: bare, outer: coatedRadius, inner: coreRadius },
            { y: length, outer: coatedRadius, inner: coreRadius },
          ],
        },
        color: "#5a3a2a",
      },
      {
        id: "ember",
        shape: {
          type: "tube",
          segments: 8,
          stations: [
            { y: length, outer: coatedRadius },
            { y: add(length, coated), outer: coreRadius },
          ],
        },
        color: "#e05a1f",
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "core",
          align: { y: "min" },
          offset: { y: mul(0.5, bare) },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: core,
        length: bare,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        symmetry: "round",
        at: { part: "ember", align: { y: "max" } },
      },
    ]),
    physics: { mass, material: "wood" },
  };
}
