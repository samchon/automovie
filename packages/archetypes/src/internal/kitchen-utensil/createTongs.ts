import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const STEEL: string = "#cfd2d6";

/** Tongs lying along `+Z`, their two arms hinged at the back and spread. */
export function createTongs(
  params: AutoMovieArchetypeKitchenUtensil.ITongsParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = quantity<Dimension>("armLength");
  const armWidth = quantity<Dimension>("armWidth");
  const thickness = quantity<Dimension>("armThickness");
  const openWidth = quantity<Dimension>("openWidth");
  const half = scaled(0.5, openWidth);
  const pivot = scaled(0.5, armWidth);
  const y = scaled(0.5, thickness);
  const tipDepth = scaled(0.04, length);
  const arm = (side: 1 | -1): Node<IAutoMovieModelElement> => ({
    id: side > 0 ? "armLeft" : "armRight",
    shape: {
      type: "plate",
      width: armWidth,
      thickness,
      from: { part: null, offset: { x: scaled(side, pivot), y } },
      to: { part: null, offset: { x: scaled(side, half), y, z: length } },
      lies: "below",
    },
    color: STEEL,
    surface: "steel",
  });
  const tip = (side: 1 | -1): Node<IAutoMovieModelElement> => ({
    id: side > 0 ? "tipLeft" : "tipRight",
    shape: {
      type: "ellipsoid",
      radii: { x: scaled(0.5, armWidth), y, z: tipDepth },
      latitudes: 4,
      longitudes: 12,
    },
    color: STEEL,
    surface: "steel",
  });
  const joint = (side: 1 | -1): Node<IAutoMovieModelJoint<Affordance>> => ({
    id: side > 0 ? "leftArm" : "rightArm",
    kind: "hinge",
    at: {
      part: null,
      offset: { x: scaled(side, pivot), y },
      facing: { out: { x: 0, y: -side, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    travel: {
      point: {
        part: side > 0 ? "tipLeft" : "tipRight",
        align: { x: side > 0 ? "min" : "max" },
      },
      plane: {
        part: null,
        facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
    },
    carries:
      side > 0 ? ["armLeft", "tipLeft"] : ["armRight", "tipRight"],
    rides: null,
  });
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "tongs",
    draw: declareKitchenDraw({
      kind: "tongs",
      seed,
      fixed,
      reasons: {
        armLength: "Each arm has a positive length.",
        armWidth: "Each arm has a positive width.",
        armThickness: "Each arm has a positive thickness.",
        openWidth: "The open tips stand apart.",
        mass: "The tongs have a positive mass.",
      },
      constraints: [
        {
          terms: { openWidth: 1, armWidth: -2 },
          minimum: 0,
          reason: "The arms spread from the spring to the open tips.",
        },
        {
          terms: { armLength: 1, openWidth: -1 },
          minimum: 0,
          reason: "The arms are longer than their opening.",
        },
      ],
    }),
    parts: [
      {
        id: "spring",
        shape: { type: "cylinder", radius: armWidth, height: thickness },
        color: "#7c8087",
        surface: "steel",
      },
      arm(1),
      arm(-1),
      tip(1),
      tip(-1),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: scaled(-1, armWidth) } },
        child: { part: "spring", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: half, y, z: length } },
        child: { part: "tipLeft" },
      },
      {
        parent: { part: null, offset: { x: scaled(-1, half), y, z: length } },
        child: { part: "tipRight" },
      },
    ],
    joints: [joint(1), joint(-1)],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y, z: scaled(0.45, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: scaled(0.55, openWidth),
        length: scaled(0.4, length),
        rides: null,
      },
      {
        id: "tips",
        kind: "bar",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(-1, half), y, z: difference(length, tipDepth) },
        },
        to: {
          part: null,
          offset: { x: half, y, z: difference(length, tipDepth) },
        },
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
