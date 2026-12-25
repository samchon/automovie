import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { DESK_TOOLS_BUILDS } from "./DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "./DESK_TOOLS_COLORS";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

/**
 * A shut ink pad: a felt block in an open tray, standing proud of its rim,
 * under a hollow lid that rests on the rim and turns about its back edge.
 */
export function createInkPad(
  params: AutoMovieArchetypeDeskTools.IInkPadParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build: made, colors: chosen, ...fixed } = params;
  const build = { ...DESK_TOOLS_BUILDS.inkPad, ...made };
  const colors = { ...DESK_TOOLS_COLORS.inkPad, ...chosen };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const tray = quantity<Dimension>("trayHeight");
  const pad = quantity<Dimension>("padThickness");
  const lid = quantity<Dimension>("lidHeight");
  const inset = quantity<Dimension>("inset");
  const floor = scaled(build.floor, tray);
  const lip = scaled(build.lip, lid);
  const face = sum<Dimension>(tray, pad);
  const halfWidth = scaled(0.5, width);
  const halfDepth = scaled(0.5, depth);
  const inner = difference<Dimension>(width, scaled(2, inset));
  const reach = difference<Dimension>(depth, scaled(2, inset));
  const rectangle = (x: Bind, y: Bind) => [
    { x: scaled(-1, x), y: scaled(-1, y) },
    { x, y: scaled(-1, y) },
    { x, y },
    { x: scaled(-1, x), y },
  ];
  // A frame as wide as the case, its wall within the pad's inset.
  const rim = (
    name: string,
    height: Bind,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer: rectangle(halfWidth, halfDepth),
      holes: [
        rectangle(
          difference(halfWidth, scaled(build.wall, inset)),
          difference(halfDepth, scaled(build.wall, inset)),
        ),
      ],
      depth: height,
    },
    color: colors.case,
    surface: "plastic",
  });
  return {
    type: "model",
    location,
    id: id ?? "deskTools",
    name: "inkPad",
    draw: {
      family: "deskTools",
      units: DESK_TOOLS_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "inkPad",
          options: {
            stapler: {},
            rubberStamp: {},
            inkPad: {
              limits: authoredLimits(DESK_TOOLS_UNITS, {
                width: "The tray has a positive width.",
                depth: "The tray has a positive depth.",
                trayHeight: "The tray has a positive height.",
                padThickness: "The pad stands proud of the tray's rim.",
                lidHeight: "The lid has a positive height.",
                inset: "The pad sits inside the tray's rim.",
                mass: "The pad has a positive mass.",
              }),
            },
            fileFolder: {},
          },
        },
      },
      constraints: [
        {
          terms: { width: 1, inset: -2 },
          minimum: 0,
          reason: "The pad stays within the tray's width.",
        },
        {
          terms: { depth: 1, inset: -2 },
          minimum: 0,
          reason: "The pad stays within the tray's depth.",
        },
        {
          terms: { lidHeight: build.lip, padThickness: -1 },
          minimum: 0,
          reason: "The shut lid clears the inked face.",
        },
      ],
    },
    parts: [
      {
        id: "trayFloor",
        shape: { type: "box", width, height: floor, depth },
        color: colors.case,
        surface: "plastic",
      },
      rim("trayRim", difference(tray, floor)),
      {
        id: "pad",
        shape: {
          type: "box",
          width: inner,
          height: difference(face, floor),
          depth: reach,
        },
        color: colors.pad,
        surface: "felt",
      },
      rim("lidRim", lip),
      {
        id: "lidTop",
        shape: { type: "box", width, height: difference(lid, lip), depth },
        color: colors.case,
        surface: "plastic",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "trayFloor", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: floor }, turn: { x: -90 } },
        child: { part: "trayRim", align: { z: "min" } },
      },
      {
        parent: { part: null, offset: { y: floor } },
        child: { part: "pad", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: tray }, turn: { x: -90 } },
        child: { part: "lidRim", align: { z: "min" } },
      },
      {
        parent: { part: null, offset: { y: sum(tray, lip) } },
        child: { part: "lidTop", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: tray, z: scaled(-1, halfDepth) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: build.opening,
        carries: ["lidRim", "lidTop"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "padFace",
        at: { part: null, offset: { y: face } },
        width: inner,
        depth: reach,
        rides: null,
      },
      {
        id: "lidEdge",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: sum(tray, scaled(0.5, lid)), z: halfDepth },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: lid,
        length: width,
        rides: "lid",
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
