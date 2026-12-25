import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RACQUET_COLORS } from "./RACQUET_COLORS";

/** BWF Law 2.2.1's count of feathers fixed in the shuttlecock's base. */
const SHUTTLECOCK_FEATHERS: number = 16;

/**
 * A cork with its round nose at the origin and a skirt of feathers that opens
 * from its flat top, each a quill that carries a vane over its outer length.
 */
export function declareShuttlecock(
  params: Pick<AutoMovieArchetypeShuttlecock.IParams, "id" | "location" | "colors">,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeShuttlecock.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  type Dimension = AutoMovieArchetypeShuttlecock.Dimension;
  type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
  type Width = ReturnType<typeof quantity<Dimension>>;
  const colors = { ...RACQUET_COLORS.shuttlecock, ...params.colors };
  const corkDiameter = quantity<Dimension>("corkDiameter");
  const corkHeight = quantity<Dimension>("corkHeight");
  const featherLength = quantity<Dimension>("featherLength");
  const rootWidth = quantity<Dimension>("rootWidth");
  const vaneThickness = quantity<Dimension>("vaneThickness");
  const radius = scaled(0.5, corkDiameter);
  // The base's top, where the feather's length starts. A feather's anchors name no
  // part: only those stand in the frame of their own copy round the skirt.
  const base: Anchor = {
    part: null,
    offset: {
      x: scaled(0.5, quantity<Dimension>("quillCircle")),
      y: corkHeight,
    },
  };
  // The tip stands at the feather's length from the base's top, straight above
  // the skirt's rim.
  const top: Anchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: {
          x: scaled(0.5, quantity<Dimension>("skirtDiameter")),
          y: sum(corkHeight, featherLength),
        },
      },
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
      stop: {
        plane: {
          part: null,
          offset: {
            y: difference(corkHeight, quantity<Dimension>("seatDepth")),
          },
        },
      },
    },
  };
  // Where the barbs begin, measured back from the tip.
  const barbs: Anchor = {
    part: null,
    cast: {
      from: top,
      toward: { to: base },
      stop: { distance: quantity<Dimension>("vaneLength"), from: top },
    },
  };
  const section = (at: Anchor, thickness: Width, width: Width): Anchor[] =>
    ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(
      ([x, z]): Anchor => ({
        ...at,
        offset: { x: scaled(x, thickness), z: scaled(z, width) },
      }),
    );
  const copies = (part: string): string[] =>
    Array.from({ length: SHUTTLECOCK_FEATHERS }, (_, i) => `${part}-${i + 1}`);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "shuttlecock",
    name: "badminton shuttlecock",
    draw,
    parts: [
      {
        id: "cork",
        color: colors.cork,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, round: { radius } },
            { y: corkHeight, outer: radius },
          ],
        },
      },
      {
        // It tapers from its root to the thickness of the vane at the tip.
        id: "quill",
        color: colors.quill,
        shape: {
          type: "convex",
          points: [
            ...section(root, rootWidth, rootWidth),
            ...section(top, vaneThickness, vaneThickness),
          ],
        },
      },
      {
        id: "vane",
        color: colors.vane,
        shape: {
          type: "convex",
          points: [
            ...section(barbs, vaneThickness, rootWidth),
            ...section(top, vaneThickness, quantity<Dimension>("vaneTipWidth")),
          ],
        },
      },
    ],
    repeats: [
      {
        parts: ["quill", "vane"],
        course: { type: "circle", clockwise: true },
        count: SHUTTLECOCK_FEATHERS,
        first: 1,
      },
    ],
    // Each quill is set in the cork and carries its vane, which laps over the next.
    fits: [
      { parts: ["cork", "quill"], depth: quantity<Dimension>("seatDepth") },
      { parts: ["quill", "vane"], depth: scaled(0.5, rootWidth) },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cork", align: { y: "min" } },
      },
    ],
    // The vanes of neighbouring feathers lap over each other; their quills do not.
    relations: [{ type: "apart", things: ["quill"], from: ["quill"] }],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "cork",
          align: { y: "min" },
          offset: { y: radius },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        aperture: corkDiameter,
      },
      {
        id: "face",
        at: {
          part: "cork",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [
        {
          parts: [...copies("quill"), ...copies("vane")],
          mass: quantity<Dimension>("skirtMass"),
        },
      ],
      material: "composite",
      acoustic: "soft",
    },
  };
}
