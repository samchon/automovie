import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Turns of the four wire loops about the whisk's axis, degrees. */
const ROLLS: readonly number[] = [0, 45, 90, 135];

/** A balloon whisk lying along `+Z`: handle and four wire loops. */
export function createWhisk(
  params: AutoMovieArchetypeKitchenUtensil.IWhiskParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const half = scaled(0.5, quantity<Dimension>("headWidth"));
  const headLength = quantity<Dimension>("headLength");
  const wire = scaled(0.5, quantity<Dimension>("wireDiameter"));
  const root = scaled(0.2, handleDiameter);
  const crown = difference<Dimension>(headLength, half);
  const loops: Node<IAutoMovieModelElement>[] = ROLLS.map((_roll, index) => ({
    id: `wire-${index}`,
    shape: {
      type: "path",
      radius: wire,
      points: [
        { x: scaled(-1, root), y: 0, z: 0 },
        {
          center: { x: 0, y: crown },
          radii: { x: half, y: half },
          from: 180,
          to: 0,
          segments: 16,
        },
        { x: root, y: 0, z: 0 },
      ],
    },
    color: "#cfd2d6",
    surface: "steel",
  }));
  const connections: Node<IAutoMovieModelConnection>[] = ROLLS.map(
    (roll, index) => ({
      parent: {
        part: null,
        offset: { y: half, z: handleLength },
        turn: { x: 90, y: roll },
      },
      child: { part: `wire-${index}` },
    }),
  );
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "whisk",
    draw: declareKitchenDraw({
      kind: "whisk",
      seed,
      fixed,
      reasons: {
        handleLength: "The handle has a positive length.",
        handleDiameter: "The handle is a positive diameter.",
        headLength: "The loops reach beyond the handle.",
        headWidth: "The loops have a positive width.",
        wireDiameter: "The wire is a positive diameter.",
        mass: "The whisk has a positive mass.",
      },
      constraints: [
        {
          terms: { headLength: 1, headWidth: -0.5 },
          minimum: 0,
          reason: "Each loop reaches at least the radius of its crown.",
        },
        {
          terms: { headWidth: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The loops are wider than the handle.",
        },
      ],
    }),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, handleDiameter),
          round: true,
          from: { part: null, offset: { y: half } },
          to: { part: null, offset: { y: half, z: handleLength } },
        },
        color: "#2b2f33",
        surface: "plastic",
      },
      ...loops,
    ],
    connections,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "workingFace",
        kind: "surface",
        direction: "along",
        at: {
          part: null,
          offset: { y: half, z: sum(handleLength, headLength) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
