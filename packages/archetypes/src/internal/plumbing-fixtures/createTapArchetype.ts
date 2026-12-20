import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";
import { TAP_BANDS } from "./TAP_BANDS";
import { TAP_UNITS } from "./TAP_UNITS";


/** A single-lever mixer tap of a sink or a basin. */
export function createTapArchetype(
  params: AutoMovieArchetypeTap.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTap.Affordance,
  AutoMovieArchetypeTap.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const reach = { dimension: "reach" } as const;
  const outlet = { dimension: "outlet" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = params.spoutDiameter / 2;
  const axis = { operator: "+", left: outlet, right: radius } as const;
  const bodyRadius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tap",
    name: "mixer tap",
    draw: {
      family: "tap",
      units: TAP_UNITS,
      seed,
      fixed: params,
      bands: TAP_BANDS,
      limits: {
        diameter: { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "Body diameter" },
        mass: { unit: "kg", minimum: 0, maximum: null, open: "minimum", required: true, source: "Mixer mass" },
      },
      constraints: [
        { terms: { height: 1, outlet: -1 }, minimum: params.spoutDiameter, reason: "The spout attaches below the lever." },
        { terms: { reach: 1, diameter: -0.5 }, minimum: params.spoutDiameter, reason: "The outlet clears the body." },
      ],
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "strut",
          radius: bodyRadius,
          from: { part: null },
          to: { part: null, offset: { y: height } },
        },
        color: "#c9ccd1",
      },
      {
        id: "spout",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: axis, z: bodyRadius } },
          to: { part: null, offset: { y: axis, z: reach } },
        },
        color: "#c9ccd1",
      },
      { id: "lever", shape: { type: "box", ...params.lever }, color: "#b9bcc0" },
    ],
    connections: [
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "lever", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lever",
        kind: "knob",
        // On the body's axis, a lever's height above its top.
        at: { part: "body", align: { y: "max" }, offset: { y: params.lever.height } },
        carries: ["lever"],
        grip: "precision",
        aperture: params.lever.width,
        travel: params.turn,
      },
    ],
    sites: [
      {
        id: "spout",
        kind: "socket",
        // Under the spout's end, one radius back from its tip.
        at: {
          part: "spout",
          align: { y: "max" },
          axes: "model",
          offset: { y: -radius, z: -radius },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
