import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { drawWindowCovering } from "./drawWindowCovering";

type Affordance = AutoMovieArchetypeWindowCovering.Affordance;
type Dimension = AutoMovieArchetypeWindowCovering.Dimension;

/**
 * The cloth of one side of a curtain, hanging flat from its heading.
 *
 * The part is called `panel` and turned so that its own `-Z` edge is the
 * heading: the textile law lays its first row of particles along that edge.
 */
export function createCurtainPanelArchetype(
  params: AutoMovieArchetypeWindowCovering.ICurtainPanelParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "curtain panel",
    draw: drawWindowCovering(params, seed),
    parts: [
      {
        id: "panel",
        shape: {
          type: "box",
          width,
          height: thickness,
          depth: { dimension: "length" },
        },
        surface: "fabric",
        color: "#a83a32",
      },
    ],
    connections: [placeAt("panel", {}, { z: "min" }, { x: 90 })],
    sites: touching([
      {
        id: "heading",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "panel",
          align: { z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "lowerHem",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "panel",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
    ]),
    physics: {
      massPer: {
        squareMetre: { dimension: "arealMass" },
        part: "panel",
        across: "y",
      },
      material: "fabric",
      acoustic: "soft",
    },
  };
}
