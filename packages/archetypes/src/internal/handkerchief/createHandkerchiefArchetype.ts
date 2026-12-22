import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { HANDKERCHIEF_UNITS } from "./HANDKERCHIEF_UNITS";

type Dimension = AutoMovieArchetypeHandkerchief.Dimension;
type Affordance = AutoMovieArchetypeHandkerchief.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const LINEN: string = "#f2eee4";

/** A square handkerchief, folded in quarters or opened flat. */
export function createHandkerchiefArchetype(
  params: AutoMovieArchetypeHandkerchief.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, state, ...fixed } = params;
  const side = quantity<Dimension>("sideLength");
  const thickness = quantity<Dimension>("thickness");
  const folded = state === "folded";
  const size = folded ? scaled(0.5, side) : side;
  const stack = folded ? scaled(4, thickness) : thickness;
  const layers: readonly number[] = folded ? [0, 1, 2, 3] : [0];
  const parts: Node<IAutoMovieModelElement>[] = layers.map((layer) => ({
    id: `layer-${layer}`,
    shape: { type: "box", width: size, height: thickness, depth: size },
    color: LINEN,
    surface: "fabric",
  }));
  const connections: Node<IAutoMovieModelConnection>[] = layers.map(
    (layer) => ({
      parent:
        layer === 0
          ? { part: null }
          : { part: `layer-${layer - 1}`, align: { y: "max" } },
      child: { part: `layer-${layer}`, align: { y: "min" } },
    }),
  );
  const corner = scaled(0.5, size);
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "centerDab",
      kind: "surface",
      direction: "normal",
      at: { part: null, offset: { y: stack } },
      width: scaled(0.5, size),
      depth: scaled(0.5, size),
    },
    {
      id: "grip",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: scaled(0.5, stack) },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: stack,
    },
    {
      id: "cornerPinch",
      kind: "handle",
      symmetry: "none",
      at: {
        part: null,
        offset: { x: corner, y: scaled(0.5, stack), z: corner },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: stack,
    },
  ];
  if (folded)
    sites.push({
      id: "pocketFold",
      kind: "surface",
      direction: "normal",
      at: {
        part: null,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: size,
      depth: size,
    });
  return {
    type: "model",
    location,
    id: id ?? "handkerchief",
    name: "handkerchief",
    draw: {
      family: "handkerchief",
      units: HANDKERCHIEF_UNITS,
      seed,
      fixed,
      bands: {},
      limits: authoredLimits(HANDKERCHIEF_UNITS, {
        sideLength: "The square has a positive side.",
        thickness: "The cloth has a positive thickness.",
        arealMass: "The cloth has a positive mass per area.",
      }),
    },
    parts,
    connections,
    sites,
    physics: {
      // The weave's mass per volume is its mass per area over its thickness.
      density: {
        operator: "/",
        left: quantity<Dimension>("arealMass"),
        right: thickness,
      },
      material: "fabric",
      rests: "fabric",
    },
  };
}
