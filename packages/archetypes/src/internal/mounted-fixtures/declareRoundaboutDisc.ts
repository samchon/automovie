import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/**
 * A round platform on the spindle with four upright grab bars inboard of its
 * rim, a quarter turn apart.
 */
export function declareRoundaboutDisc(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.DiscAffordance,
  AutoMovieArchetypeRoundabout.DiscDimension
> {
  // 60 kg a square metre of steel deck: a provisional construction estimate.
  const { radius, height, discMass: mass, deck, inboard, barDiameter, gripLength, barHeight } = params;
  const reach = radius - inboard;
  const across = 2 * radius;
  return {
    type: "model",
    location: params.location,
    id: `${params.id ?? "roundabout"}-disc`,
    name: "roundabout disc",
    draw: {
      family: "roundaboutDisc",
      units: { radius: "m", height: "m", mass: "kg" },
      fixed: { radius, height, mass },
      limits: {
        height: { unit: "m", required: true, minimum: deck, open: "minimum", maximum: params.maximumHeight, source: "Platform installation clearance" },
        radius: { unit: "m", required: true, minimum: inboard + barDiameter, open: "minimum", maximum: null, source: "Separate the four grab bars" },
      },
    },
    parts: [
      {
        id: "platform",
        color: "#3a86ff",
        shape: { type: "cylinder", radius, height: deck },
      },
      {
        id: "bar",
        color: "#333333",
        shape: {
          type: "strut",
          radius: barDiameter / 2,
          from: { part: null, offset: { z: reach } },
          to: { part: null, offset: { y: barHeight, z: reach } },
        },
      },
    ],
    // Four posts a quarter turn apart, the first toward +Z: `bar0Post` to
    // `bar3Post`, each with its grab site `bar0` to `bar3`.
    repeats: [
      {
        parts: ["bar"],
        separator: "",
        tail: "Post",
        at: { part: "platform", align: { y: "max" } },
        course: { type: "circle" },
        count: 4,
        sites: [
          {
            id: "bar",
            kind: "handle",
            symmetry: "round",
            grip: "power",
            // In the copy's own frame, so that the contact faces out along its
            // radius whichever way the strut's roll lies.
            at: {
              part: null,
              offset: { y: barHeight - gripLength / 2, z: reach },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            length: gripLength,
            aperture: barDiameter,
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "platform",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width: across,
        depth: across,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
