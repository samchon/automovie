import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { ROUNDABOUT_BAR } from "./ROUNDABOUT_BAR";
import { ROUNDABOUT_DECK } from "./ROUNDABOUT_DECK";
import { ROUNDABOUT_INBOARD } from "./ROUNDABOUT_INBOARD";

/**
 * A round platform on the spindle with four upright grab bars inboard of its
 * rim, a quarter turn apart.
 */
export function declareRoundaboutDisc(
  radius: number,
  height: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.DiscAffordance,
  AutoMovieArchetypeRoundabout.DiscDimension
> {
  // 60 kg a square metre of steel deck: a provisional construction estimate.
  const mass: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 60 * Math.PI, powers: { radius: 2 } }] },
    { radius },
  );
  const reach: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { radius: 1 } },
        { factor: -ROUNDABOUT_INBOARD },
      ],
    },
    { radius },
  );
  const across: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 2, powers: { radius: 1 } }] },
    { radius },
  );
  return {
    name: "roundabout disc",
    dimensions: {
      family: "roundaboutDisc",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: { radius: "m", height: "m", mass: "kg" },
    },
    derived: { radius, height, mass },
    parts: [
      {
        id: "platform",
        color: "#3a86ff",
        shape: { type: "cylinder", radius, height: ROUNDABOUT_DECK },
      },
      {
        id: "bar",
        color: "#333333",
        shape: {
          type: "strut",
          radius: 0.02,
          from: { part: null, offset: { z: reach } },
          to: { part: null, offset: { y: ROUNDABOUT_BAR, z: reach } },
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
              offset: { y: ROUNDABOUT_BAR, z: reach },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            length: 0.2,
            aperture: 0.03,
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
