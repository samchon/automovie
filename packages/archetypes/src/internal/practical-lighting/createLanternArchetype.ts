import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { drawLight } from "./drawLight";
import { shadeWall } from "./shadeWall";

type Dimension = AutoMovieArchetypeLantern.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The painted tin of the fount and the cap. */
const TIN: string = "#9c2a22";

/** The bail's wire. */
const WIRE: string = "#4a4d50";

/**
 * A hurricane lantern standing on its fount, its flame in a hollow glass globe
 * and its bail raised along X, hinged at the fount's rim.
 */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLantern.Affordance, Dimension> {
  const wire: Bind = quantity("wire");
  const wireRadius: Bind = scaled(0.5, wire);
  const lid = { part: "fount", align: { y: "max" } } as const;
  // The bail is held at its middle, the frame kept square to the model.
  const hold = {
    part: "bail",
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  // The raised height is read at the top of the wire. A side wire rises from
  // the fount's rim to it.
  const wireOf = (
    x: "min" | "max",
  ): Pick<
    IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeStrut, Dimension>,
    "from" | "to"
  > => ({
    from: { part: "fount", align: { x, y: "max" } },
    to: {
      part: "fount",
      align: { x, y: "min" },
      axes: "model",
      offset: { y: difference(quantity("bail"), wireRadius) },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "lantern",
    draw: drawLight("lantern", params, seed),
    parts: [
      {
        id: "fount",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("base")),
          from: { part: null },
          to: { part: null, offset: { y: quantity("fount") } },
        },
        color: TIN,
      },
      {
        id: "globe",
        shape: shadeWall<Dimension>(
          scaled(0.5, quantity("shade")),
          scaled(0.5, quantity("crown")),
          quantity("height"),
          quantity("wall"),
        ),
        color: "#e8eef0",
        // Blended glass swatch so a staged emitter stays visible inside the globe.
        opacity: 0.15,
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("crown")),
          from: { part: "globe", align: { y: "max" } },
          to: { part: null, offset: { y: quantity("overall") } },
        },
        color: TIN,
      },
      {
        id: "bailLeft",
        shape: { type: "strut", radius: wireRadius, ...wireOf("max") },
        color: WIRE,
      },
      {
        id: "bailRight",
        shape: { type: "strut", radius: wireRadius, ...wireOf("min") },
        color: WIRE,
      },
      {
        id: "bail",
        shape: {
          type: "strut",
          radius: wireRadius,
          from: { part: "bailRight", align: { y: "max" } },
          to: { part: "bailLeft", align: { y: "max" } },
        },
        color: WIRE,
      },
    ],
    connections: [
      { parent: lid, child: { part: "globe", align: { y: "min" } } },
    ],
    joints: [
      {
        // The bail falls back until its wire lies on the floor.
        id: "bail",
        kind: "hinge",
        at: {
          ...lid,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          axes: "model",
        },
        travel: {
          point: { part: "bail" },
          plane: { part: null, offset: { y: wireRadius } },
        },
        carries: ["bailLeft", "bailRight", "bail"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: hold,
        grip: "hook",
        aperture: wire,
        length: quantity("base"),
      },
      { id: "hook", kind: "hook", at: hold },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: lid,
      },
    ],
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
