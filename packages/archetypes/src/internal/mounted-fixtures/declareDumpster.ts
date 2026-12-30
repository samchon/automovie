import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { declareBinShell } from "./declareBinShell";

type Dimension = AutoMovieArchetypeBin.Dimension;

const POCKETS = [
  { id: "pocket-left", sign: 0.5, inner: "min" },
  { id: "pocket-right", sign: -0.5, inner: "max" },
] as const;

/**
 * A front-load dumpster: an open steel body whose upper part reaches forward
 * over its narrower base, under a lid that slopes from its higher back to its
 * front and is hinged along the back. A sleeve open at both ends lies along each
 * side of that part for the truck's forks.
 */
export function declareDumpster(
  params: AutoMovieArchetypeBin.IDumpsterParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.dumpster, ...params.colors };
  const look = { color: colors.body, surface: "steel" } as const;
  const pocketWidth = quantity<Dimension>("pocketWidth");
  const pocketHeight = quantity<Dimension>("pocketHeight");
  // The catalogue width is taken over both fork pockets.
  const width = difference(
    quantity<Dimension>("width"),
    scaled(2, pocketWidth),
  );
  const depth = quantity<Dimension>("depth");
  const wall = quantity<Dimension>("wall");
  const lid = quantity<Dimension>("lidThickness");
  // The catalogue heights are taken over the closed lid.
  const frontTop = difference(quantity<Dimension>("height"), lid);
  const backTop = difference(quantity<Dimension>("top"), lid);
  const front = scaled(0.5, depth);
  const back = scaled(-0.5, depth);
  const foot = sum(back, quantity<Dimension>("baseDepth"));
  const waist = quantity<Dimension>("waist");
  const shell = declareBinShell(
    [
      { x: back, y: backTop },
      { x: back, y: 0 },
      { x: foot, y: 0 },
      { x: foot, y: waist },
      { x: front, y: waist },
      { x: front, y: frontTop },
    ],
    look,
    width,
  );
  const inside = {
    width: difference(pocketWidth, scaled(2, wall)),
    height: difference(pocketHeight, scaled(2, wall)),
  };
  return {
    type: "model",
    rig: { symmetries: sidesAlike([["pocket-left", "pocket-right"]]) },
    location: params.location,
    id: params.id ?? "dumpster",
    name: "dumpster",
    draw,
    relations: [
      { type: "on", things: ["pocket-left"], of: "side-left" },
      { type: "on", things: ["pocket-right"], of: "side-right" },
    ],
    parts: [
      ...shell.parts,
      ...POCKETS.map(({ id: pocket }) => ({
        id: pocket,
        ...look,
        shape: {
          type: "extrusion" as const,
          outer: rectangleOutline<Dimension>(pocketWidth, pocketHeight),
          wall: { thickness: wall },
          depth,
        },
      })),
      {
        id: "lid",
        color: colors.lid,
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
    connections: [
      ...shell.connections,
      ...POCKETS.map(({ id: pocket, sign, inner }) => ({
        parent: {
          part: null,
          offset: { x: scaled(sign, width), y: waist },
        },
        child: { part: pocket, align: { x: inner, y: "min" as const } },
      })),
    ],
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
    sites: touching([
      {
        id: "face",
        at: {
          part: null,
          offset: { y: scaled(0.5, sum(waist, frontTop)), z: front },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: difference(frontTop, waist),
      },
      {
        id: "mouth",
        at: {
          part: null,
          offset: { y: frontTop },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: difference(width, scaled(2, wall)),
        height: difference(depth, scaled(2, wall)),
      },
      ...POCKETS.map(({ id: pocket }) => ({
        id: pocket,
        at: {
          part: pocket,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: inside.width,
        height: inside.height,
      })),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
