import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { LURE_BUILD } from "./LURE_BUILD";
import { LURE_COLORS } from "./LURE_COLORS";
import { LURE_UNITS } from "./LURE_UNITS";
import { declareTrebleHook } from "./declareTrebleHook";

type Dimension = AutoMovieArchetypeLure.Dimension;

/**
 * A small fishing plug along `+Z`, centred on the origin: a tapered body with a
 * diving lip under its nose, which the line ties to, and two treble hooks.
 */
export function createLureArchetype(
  params: AutoMovieArchetypeLure.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLure.Affordance, Dimension> {
  const { location, id, build: ownBuild, colors: ownColors, ...fixed } = params;
  const build = { ...LURE_BUILD, ...ownBuild };
  const colors = { ...LURE_COLORS, ...ownColors };
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const hooks = (["frontHook", "rearHook"] as const).map((hook) =>
    declareTrebleHook(
      hook,
      {
        y: scaled(-build.hangs[hook].down, thickness),
        z: scaled(build.hangs[hook].ahead, length),
      },
      build,
      colors.hooks,
    ),
  );
  return {
    type: "model",
    id: id ?? "lure",
    location,
    name: "lure",
    draw: authoredDraw<Dimension>(
      "lure",
      LURE_UNITS,
      fixed,
      seed,
      undefined,
      undefined,
      {
        lip: scaled(0.9, thickness),
        hook: scaled(0.35, length),
        wire: scaled(0.1, thickness),
      },
    ),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          stations: build.section.map(([along, out]) => ({
            y: scaled<Dimension>(along, length),
            outer: scaled<Dimension>(0.5 * out, thickness),
          })),
        },
        color: colors.body,
      },
      boxPart<Dimension>(
        "lip",
        scaled(build.lipWidth, thickness),
        quantity("lip"),
        quantity("wire"),
        colors.lip,
      ),
      ...hooks.flatMap((hook) => hook.parts),
    ],
    repeats: hooks.flatMap((hook) => hook.repeats),
    connections: [
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "body", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { z: scaled(0.5, length) } },
        child: { part: "lip", align: { y: "max", z: "max" } },
      },
    ],
    fits: [
      { parts: ["body", "lip"], depth: quantity<Dimension>("wire") },
      {
        parts: ["body", "frontHook", "rearHook"],
        depth: scaled<Dimension>(0.5, quantity("wire")),
      },
      {
        parts: ["frontHook", "frontHookPoint"],
        depth: scaled<Dimension>(0.5, quantity("wire")),
      },
      {
        parts: ["rearHook", "rearHookPoint"],
        depth: scaled<Dimension>(0.5, quantity("wire")),
      },
    ],
    joints: hooks.flatMap((hook) => hook.joints),
    sites: touching([
      {
        id: "eye",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
