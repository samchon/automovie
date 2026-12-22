import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_FEATHERS } from "./SHUTTLECOCK_FEATHERS";

/**
 * A cork ball with its nose at the origin and a skirt of feathers that opens
 * from its top.
 */
export function declareShuttlecock(
  params: Pick<AutoMovieArchetypeShuttlecock.IParams, "id" | "location">,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeShuttlecock.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  const corkDiameter = { dimension: "corkDiameter" } as const;
  const featherLength = { dimension: "featherLength" } as const;
  const skirtDiameter = { dimension: "skirtDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const vaneTipHalfChord = { dimension: "vaneTipHalfChord" } as const;
  const rootWidth = { dimension: "rootWidth" } as const;
  const vaneThickness = { dimension: "vaneThickness" } as const;
  const radius = { operator: "*", left: 0.5, right: corkDiameter } as const;
  const mount = { operator: "*", left: 0.68, right: radius } as const;
  const tip = { operator: "*", left: 0.5, right: skirtDiameter } as const;
  const seat = { operator: "*", left: 1.55, right: radius } as const;
  type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, AutoMovieArchetypeShuttlecock.Dimension>;
  // The base's top, where the feather's length starts.
  const crown = { part: "cork", align: { y: "max" }, axes: "model" } as const;
  const base: Anchor = { ...crown, offset: { x: mount } };
  // The tip stands at the feather's length from the base's top, straight above
  // the skirt's rim.
  const top: Anchor = {
    part: null,
    cast: {
      from: { ...crown, offset: { x: tip, y: featherLength } },
      toward: { x: 0, y: -1, z: 0 },
      stop: { distance: featherLength, from: base },
    },
  };
  // The quill seats below the base's top; its root continues the feather's
  // line, so the feather keeps BWF's length from the base's top to its tip.
  const root: Anchor = {
    part: null,
    cast: {
      from: top,
      toward: { to: base },
      stop: { plane: { part: null, offset: { y: seat } } },
    },
  };
  const ends = [
    { at: root, low: { operator: "*", left: -0.5, right: rootWidth }, high: { operator: "*", left: 0.5, right: rootWidth } },
    {
      at: top,
      low: { operator: "*", left: -1, right: vaneTipHalfChord },
      high: vaneTipHalfChord,
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "shuttlecock",
    name: "badminton shuttlecock",
    draw,
    parts: [
      { id: "cork", color: "#ead9b8", shape: { type: "sphere", radius } },
      {
        id: "feather",
        color: "#f4f1e9",
        // Authored, against the other parts: a feather vane beside cork.
        density: 0.075,
        shape: {
          type: "convex",
          points: ends.flatMap(({ at, low, high }) => [
            { ...at, offset: { x: { operator: "*", left: -0.5, right: vaneThickness } as const, z: low } },
            { ...at, offset: { x: { operator: "*", left: 0.5, right: vaneThickness } as const, z: low } },
            { ...at, offset: { x: { operator: "*", left: 0.5, right: vaneThickness } as const, z: high } },
            { ...at, offset: { x: { operator: "*", left: -0.5, right: vaneThickness } as const, z: high } },
          ]),
        },
      },
    ],
    repeats: [
      {
        parts: ["feather"],
        course: { type: "circle", clockwise: true },
        count: SHUTTLECOCK_FEATHERS,
        first: 1,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cork", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "cork", facing: { out: { x: 0, y: -1, z: 0 } } },
        grip: "power",
        aperture: corkDiameter,
      },
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "cork",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
