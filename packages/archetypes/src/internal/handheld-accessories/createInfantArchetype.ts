import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { touching } from "../contact-surfaces/touching";
import { INFANT_COLORS } from "./INFANT_COLORS";
import { INFANT_UNITS } from "./INFANT_UNITS";

/**
 * A swaddled infant: a coarse bundle with a head, carried as a prop. Its seat
 * is the origin, the body runs up `+Y` and the face looks along `+Z`. The head
 * falls back about the nape when no hand is there.
 */
export function createInfantArchetype(
  params: AutoMovieArchetypeInfant.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInfant.Affordance,
  AutoMovieArchetypeInfant.Dimension
> {
  const { squeeze, ...sizes } = params;
  const colors = { ...INFANT_COLORS, ...params.colors };
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const head = { dimension: "head" } as const;
  const headMass = { dimension: "headMass" } as const;
  const length = { dimension: "length" } as const;
  const body = { operator: "-", left: length, right: head } as const;
  const back = {
    operator: "*",
    left: { dimension: "back" },
    right: body,
  } as const;
  const radius = { operator: "*", left: 0.5, right: head } as const;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: -1, y: 0, z: 0 },
  } as const;
  const span = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured swaddled prop span.",
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "infant",
    name: "a swaddled infant",
    draw: {
      family: "infant",
      units: INFANT_UNITS,
      fixed: { back: BACK, neck: NECK, ...sizes },
      seed,
      limits: {
        width: span, depth: span, length: span,
        head: { ...span, maximum: "length", open: "both", source: "The head leaves a positive bundle length." },
        mass: { ...span, unit: "kg", source: "Complete prop on the scale." },
        back: { ...span, unit: "", maximum: 1, source: "The hand lies on the bundle's back." },
        neck: { ...span, unit: "degrees", maximum: 90, source: "The head falls back until the neck ends it." },
        headMass: {
          ...span, unit: "kg", maximum: "mass", open: "both",
          source: "The head and the wrapped body each carry positive mass.",
        },
      },
    },
    parts: [
      {
        id: "bundle",
        shape: { type: "box", width, height: body, depth },
        color: colors.bundle,
        ...(squeeze === undefined ? {} : { yields: squeeze }),
        mass: { operator: "-", left: mass, right: headMass },
      },
      {
        id: "head",
        shape: { type: "sphere", radius },
        color: colors.head,
        mass: headMass,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "bundle", align: { y: "min" } },
      },
      {
        parent: { part: "bundle", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    joints: [
      {
        // About the nape, so the head leaves the bundle's top as it falls back.
        id: "neck",
        kind: "hinge",
        at: {
          part: "bundle",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: { dimension: "neck" },
        carries: ["head"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "seat",
        symmetry: "round",
        at: {
          part: "bundle",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        aperture: depth,
        length: width,
      },
      {
        id: "nape",
        at: {
          part: "bundle",
          align: { y: "max", z: "min" },
          facing: behind,
        },
        width,
      },
      {
        id: "back",
        at: {
          part: "bundle",
          align: { y: "min", z: "min" },
          offset: { y: back },
          facing: behind,
        },
        width,
      },
      {
        id: "mouth",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      { id: "head", at: { part: "head" } },
    ]),
    physics: { mass, material: "fabric" },
  };
}
/** An estimated place of the supporting hand up the back, and how far a head falls. */
const BACK: number = 0.55;

const NECK: number = 45;
