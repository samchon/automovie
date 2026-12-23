import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBinShell } from "./declareBinShell";

type Dimension = AutoMovieArchetypeBin.Dimension;

/**
 * A front-load dumpster: an open steel body whose upper half reaches forward
 * over its narrower base, under a lid that slopes from its higher back to its
 * front and is hinged along the back.
 */
export function declareDumpster(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const wall = quantity<Dimension>("wall");
  const lid = quantity<Dimension>("lidThickness");
  // The catalogue heights are taken over the closed lid.
  const frontTop = difference(quantity<Dimension>("height"), lid);
  const backTop = difference(quantity<Dimension>("top"), lid);
  const front = scaled(0.5, depth);
  const back = scaled(-0.5, depth);
  const foot = sum(back, quantity<Dimension>("baseDepth"));
  const waist = scaled(0.5, frontTop);
  const shell = declareBinShell(
    [
      { x: front, y: frontTop },
      { x: front, y: waist },
      { x: foot, y: waist },
      { x: foot, y: 0 },
      { x: back, y: 0 },
      { x: back, y: backTop },
    ],
    [
      { x: difference(front, wall), y: frontTop },
      { x: difference(front, wall), y: sum(waist, wall) },
      { x: difference(foot, wall), y: sum(waist, wall) },
      { x: difference(foot, wall), y: wall },
      { x: sum(back, wall), y: wall },
      { x: sum(back, wall), y: backTop },
    ],
    { color: "#2c4f7c", surface: "steel" },
  );
  return {
    type: "model",
    location,
    id: id ?? "dumpster",
    name: "dumpster",
    draw,
    parts: [
      ...shell.parts,
      {
        id: "lid",
        color: "#1d1d1d",
        shape: {
          type: "plate",
          width,
          thickness: lid,
          from: { part: null, offset: { y: backTop, z: back } },
          to: { part: null, offset: { y: frontTop, z: front } },
          lies: "above",
        },
      },
    ],
    connections: shell.connections,
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: backTop, z: back },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("lidTravel"),
        carries: ["lid"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "front",
        kind: "surface",
        at: {
          part: null,
          offset: { y: scaled(0.75, frontTop), z: front },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: waist,
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: frontTop },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: difference(width, scaled(2, wall)),
        height: difference(depth, scaled(2, wall)),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
