import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * Spring tongs lying on their long edges along `+Z`: one bent steel strip whose
 * two arms face each other and close together about the ends of its bend.
 *
 * A staging closes the arms and lets them open again. The tongs state no spring
 * force.
 */
export function createTongs(
  params: AutoMovieArchetypeKitchenUtensil.ITongsParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, ...fixed } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
  const length = quantity<Dimension>("armLength");
  const armWidth = quantity<Dimension>("armWidth");
  const thickness = quantity<Dimension>("armThickness");
  const openWidth = quantity<Dimension>("openWidth");
  const half = scaled(0.5, openWidth);
  const bend = scaled(0.5, quantity<Dimension>("bendWidth"));
  const y = scaled(0.5, armWidth);
  const tipHeight = quantity<Dimension>("tipHeight");
  const tipHalf = scaled(0.5, quantity<Dimension>("tipLength"));
  const tipRadius = scaled(0.5, quantity<Dimension>("tipThickness"));
  const arm = (side: 1 | -1): Node<IAutoMovieModelElement> => ({
    id: side > 0 ? "armLeft" : "armRight",
    shape: {
      type: "plate",
      width: armWidth,
      thickness,
      across: { x: 0, y: 1, z: 0 },
      from: { part: null, offset: { x: scaled(side, bend), y } },
      to: { part: null, offset: { x: scaled(side, half), y, z: length } },
      lies: side > 0 ? "above" : "below",
    },
    color: painted.steel,
    surface: "steel",
  });
  const tip = (side: 1 | -1): Node<IAutoMovieModelElement> => ({
    id: side > 0 ? "tipLeft" : "tipRight",
    shape: {
      type: "ellipsoid",
      radii: { x: tipRadius, y: scaled(0.5, tipHeight), z: tipHalf },
    },
    color: painted.steel,
    surface: "steel",
  });
  const tipFace = (side: 1 | -1): Node<IAutoMovieModelSite<Affordance>> => ({
    id: side > 0 ? "leftTip" : "rightTip",
    at: {
      part: side > 0 ? "tipLeft" : "tipRight",
      align: { x: side > 0 ? "min" : "max" },
      axes: "model",
      facing: { out: { x: -side, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    width: scaled(0.5, tipHeight),
    depth: tipHalf,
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
      // Estimates, which stand until the author states the sizes.
      open: {
        tipLength: [scaled(0.06, length), "Each tip has a positive length."],
        tipThickness: [scaled(3, thickness), "Each tip has a thickness."],
        tipHeight: [scaled(1, armWidth), "Each tip has a height."],
        bendWidth: [scaled(1, armWidth), "The strip bends to a positive width."],
      },
      // A hold is left before the tips, which close by a travel, and the bend is hollow.
      constraints: [
        {
          terms: { armLength: 1, tipLength: -1 },
          minimum: 0,
          reason: "Each tip ends an arm that is longer than itself.",
        },
        {
          terms: { openWidth: 1, tipThickness: -1 },
          minimum: 0,
          reason: "The open tips leave room for food.",
        },
        {
          terms: { bendWidth: 0.5, armThickness: -1 },
          minimum: 0,
          reason: "The strip bends round an open eye.",
        },
      ],
    }),
    // The tongs lie on the strip's edge.
    relations: [{ type: "above", things: ["tipLeft", "tipRight"] }],
    parts: [
      {
        id: "spring",
        shape: {
          type: "tube",
          arc: { from: 180, to: 360 },
          stations: [
            { y: 0, outer: bend, inner: difference(bend, thickness) },
            { y: armWidth, outer: bend, inner: difference(bend, thickness) },
          ],
        },
        color: painted.steel,
        surface: "steel",
      },
      arm(1),
      arm(-1),
      tip(1),
      tip(-1),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "spring" },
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
    fits: [
      // The flared arms meet the curved spring ends over one strip thickness.
      { parts: ["spring", "armLeft", "armRight"], depth: thickness },
      // Each arm ends at its tip ellipsoid's centre.
      {
        parts: ["armLeft", "tipLeft"],
        depth: { operator: "max", left: tipRadius, right: thickness },
      },
      {
        parts: ["armRight", "tipRight"],
        depth: { operator: "max", left: tipRadius, right: thickness },
      },
    ],
    joints: [
      {
        id: "leftArm",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: bend, y },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: {
          point: { part: "tipLeft", align: { x: "min" } },
          plane: {
            part: null,
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
        },
        carries: ["armLeft", "tipLeft"],
        rides: null,
      },
      {
        // One hand closes both arms of the spring by the same angle.
        id: "rightArm",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: scaled(-1, bend), y },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["armRight", "tipRight"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: null,
          offset: { y, z: scaled(0.5, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        // The width across both open arms at their middle.
        aperture: sum(half, bend),
        length: difference<Dimension>(length, scaled(2, tipHalf)),
        rides: null,
      },
      {
        id: "tips",
        symmetry: "half",
        at: { part: null, offset: { x: scaled(-1, half), y, z: length } },
        to: { part: null, offset: { x: half, y, z: length } },
        rides: null,
      },
      tipFace(1),
      tipFace(-1),
    ]),
    rig: {
      couplings: [geared<Dimension>("rightArm", "leftArm")],
      symmetries: sidesAlike([
        ["leftArm", "rightArm"],
        ["leftTip", "rightTip"],
      ]),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
