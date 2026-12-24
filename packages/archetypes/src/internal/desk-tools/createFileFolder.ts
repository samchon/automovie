import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";
import { FOLDER_COLOR } from "./FOLDER_COLOR";

/**
 * A file folder lying flat, its spine at `-X`, its front cover opening from the
 * spine's top until its edge lies on the desk, and a tab on the back cover's
 * fore edge.
 */
export function createFileFolder(
  params: AutoMovieArchetypeDeskTools.IFolderParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    color = FOLDER_COLOR,
    ...fixed
  } = params;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const cover = quantity<Dimension>("coverThickness");
  const spine = quantity<Dimension>("spineHeight");
  const tabWidth = quantity<Dimension>("tabWidth");
  const tabLength = quantity<Dimension>("tabLength");
  const halfWidth = scaled(0.5, width);
  const halfDepth = scaled(0.5, depth);
  const left = scaled(-1, halfWidth);
  return {
    type: "model",
    location,
    id: id ?? "deskTools",
    name: "fileFolder",
    draw: {
      family: "deskTools",
      units: DESK_TOOLS_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "fileFolder",
          options: {
            stapler: {},
            rubberStamp: {},
            inkPad: {},
            fileFolder: {
              limits: authoredLimits(DESK_TOOLS_UNITS, {
                width: "The folder has a positive width.",
                depth: "The folder has a positive depth.",
                coverThickness: "The card has a positive thickness.",
                spineHeight: "The spine holds a positive thickness.",
                tabWidth: "The tab stands out a positive width.",
                tabLength: "The tab has a positive length.",
                mass: "The folder has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: { spineHeight: 1, coverThickness: -2 },
          minimum: 0,
          reason: "The spine holds both covers apart.",
        },
        {
          terms: { depth: 1, tabLength: -1 },
          minimum: 0,
          reason: "The tab lies along the fore edge.",
        },
        {
          terms: { width: 1, spineHeight: -1 },
          minimum: 0,
          reason: "The open cover reaches down to the desk.",
        },
      ],
    },
    parts: [
      {
        id: "backCover",
        shape: { type: "box", width, height: cover, depth },
        color,
        surface: "paper",
      },
      {
        id: "spine",
        shape: {
          type: "box",
          width: cover,
          height: difference(spine, scaled(2, cover)),
          depth,
        },
        color,
        surface: "paper",
      },
      {
        id: "frontCover",
        shape: { type: "box", width, height: cover, depth },
        color,
        surface: "paper",
      },
      {
        id: "tab",
        shape: {
          type: "box",
          width: tabWidth,
          height: cover,
          depth: tabLength,
        },
        color,
        surface: "paper",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "backCover", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: left, y: cover } },
        child: { part: "spine", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { y: difference(spine, cover) } },
        child: { part: "frontCover", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { x: halfWidth } },
        child: { part: "tab", align: { x: "min", y: "min" } },
      },
    ],
    joints: [
      {
        id: "frontCover",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: left, y: spine },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: {
          point: { part: "frontCover", align: { x: "max", y: "max" } },
          plane: { part: null },
        },
        carries: ["frontCover"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "spine",
        kind: "bar",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: left, y: scaled(0.5, spine), z: scaled(-1, halfDepth) },
        },
        to: {
          part: null,
          offset: { x: left, y: scaled(0.5, spine), z: halfDepth },
        },
        rides: null,
      },
      {
        id: "coverEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "frontCover",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: cover,
        length: scaled(0.5, depth),
      },
      {
        id: "tabGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: {
            x: sum(halfWidth, scaled(0.5, tabWidth)),
            y: scaled(0.5, cover),
          },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: cover,
        length: tabLength,
        rides: null,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "paper",
      rests: "paper",
    },
  };
}
type Dimension = AutoMovieArchetypeDeskTools.Dimension;

type Affordance = AutoMovieArchetypeDeskTools.Affordance;
