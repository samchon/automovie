import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

/** An ink pad in its tray under a lid hinged along the back. */
export function createInkPad(
  params: AutoMovieArchetypeDeskTools.IInkPadParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const tray = quantity<Dimension>("trayHeight");
  const pad = quantity<Dimension>("padThickness");
  const lid = quantity<Dimension>("lidHeight");
  const inset = quantity<Dimension>("inset");
  const face = sum<Dimension>(tray, pad);
  const back = scaled(-0.5, depth);
  const inner = difference<Dimension>(width, scaled(2, inset));
  const reach = difference<Dimension>(depth, scaled(2, inset));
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
                padThickness: "The pad stands above the tray.",
                lidHeight: "The lid has a positive thickness.",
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
      ],
    },
    parts: [
      {
        id: "tray",
        shape: { type: "box", width, height: tray, depth },
        color: "#2f3742",
        surface: "plastic",
      },
      {
        id: "pad",
        shape: { type: "box", width: inner, height: pad, depth: reach },
        color: "#3a3f8f",
        surface: "felt",
      },
      {
        id: "lid",
        shape: { type: "box", width, height: lid, depth },
        color: "#2f3742",
        surface: "plastic",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "tray", align: { y: "min" } } },
      {
        parent: { part: "tray", align: { y: "max" } },
        child: { part: "pad", align: { y: "min" } },
      },
      {
        parent: { part: "pad", align: { y: "max" } },
        child: { part: "lid", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: face, z: back },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 120,
        carries: ["lid"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "padFace",
        kind: "surface",
        at: { part: null, offset: { y: face } },
        width: inner,
        depth: reach,
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
