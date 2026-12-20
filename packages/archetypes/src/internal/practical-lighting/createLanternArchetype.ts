import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { LIGHT_GLOBE_TOP } from "./LIGHT_GLOBE_TOP";
import { drawLight } from "./drawLight";

/** The painted tin of the fount and the cap. */
const TIN: string = "#9c2a22";

/** The bail's wire. */
const WIRE: string = "#4a4d50";

/** A hurricane lantern standing on its fount with its bail raised along X. */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLantern.Affordance,
  AutoMovieArchetypeLantern.Dimension
> {
  const overall = { dimension: "overall" } as const;
  const bail = { dimension: "bail" } as const;
  const base = { dimension: "base" } as const;
  const height = { dimension: "height" } as const;
  const shade = { dimension: "shade" } as const;
  const mass = { dimension: "mass" } as const;
  const fount = { dimension: "fount" } as const;
  const wire = { dimension: "wire" } as const;
  const side = { operator: "*", left: 0.5, right: base } as const;
  const globed = { operator: "*", left: 0.5, right: shade } as const;
  const wireRadius = { operator: "/", left: wire, right: 2 } as const;
  const lid = { part: "fount", align: { y: "max" } } as const;
  const crown = { part: "globe", align: { y: "max" } } as const;
  // The bail is held at its middle, the frame kept square to the model.
  const hold = {
    part: "bail",
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  // The raised height is read at the top of the wire.
  const hang = { operator: "-", left: bail, right: wireRadius } as const;
  // A side wire rises from the fount's rim to the raised bail.
  const wireOf = (
    x: "min" | "max",
  ): Pick<
    IAutoMovieModelDeclaration.IBind<
      IAutoMovieModelShapeStrut,
      AutoMovieArchetypeLantern.Dimension
    >,
    "from" | "to"
  > => ({
    from: { part: "fount", align: { x, y: "max" } },
    to: {
      part: "fount",
      align: { x, y: "min" },
      axes: "model",
      offset: { y: hang },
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
          radius: side,
          from: { part: null },
          to: { part: null, offset: { y: fount } },
        },
        color: TIN,
      },
      {
        id: "globe",
        shape: {
          type: "strut",
          radius: globed,
          from: lid,
          to: { ...lid, offset: { y: height } },
        },
        color: "#e8eef0",
        // Blended glass swatch so a staged emitter stays visible inside the globe.
        opacity: 0.15,
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: LIGHT_GLOBE_TOP / 2,
          from: crown,
          to: { part: null, offset: { y: overall } },
        },
        color: TIN,
      },
      {
        id: "bailLeft",
        shape: {
          type: "strut",
          radius: wireRadius,
          ...wireOf("max"),
        },
        color: WIRE,
      },
      {
        id: "bailRight",
        shape: {
          type: "strut",
          radius: wireRadius,
          ...wireOf("min"),
        },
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
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: hold,
        grip: "hook",
        aperture: wire,
        length: base,
      },
      { id: "hook", kind: "hook", at: hold },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: lid,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
