import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntil } from "../rig-ties/shutUntil";
import { SNOWBOARD_REFERENCE } from "../sport-implements/SNOWBOARD_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

/**
 * A snowboard lying on the snow with its nose toward `-Z`, carrying two footpads, highbacks,
 * and hinged instep straps coupled to `frontBuckle` and `rearBuckle`.
 */
export function declareSnowboardPart(
  input: AutoMovieArchetypeSnowboard.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length,
    waist,
    stance,
    endLength,
    padHeight,
    padDepth,
    instep,
    strapWidth,
    strapThickness,
    backHeight,
    backThickness,
    opening,
    hip = 0.29,
    tip = 0.17,
    thickness = 0.012,
    rise = 0.046,
    massKg = 3,
    goofy = false,
  } = { ...SNOWBOARD_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.snowboard, ...input.colors };

  const half: Measure = MEASURE.times(0.5, length);
  const run: Measure = MEASURE.less(half, endLength);
  const halfway: Measure = MEASURE.plus(MEASURE.times(0.75, waist), MEASURE.times(0.25, hip));
  const section = (z: Measure, w: Measure, y: Measure): Section => {
    const l: Measure = MEASURE.times(-0.5, w);
    const r: Measure = MEASURE.times(0.5, w);
    const top: Measure = MEASURE.plus(y, thickness);
    return [
      { x: l, y, z },
      { x: r, y, z },
      { x: r, y: top, z },
      { x: l, y: top, z },
    ];
  };
  const arch = (
    inside: Measure,
    from: number,
    to: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> => ({
    center: { x: 0, y: 0 },
    radii: {
      x: MEASURE.less(MEASURE.times(0.5, padDepth), inside),
      y: MEASURE.less(instep, inside),
    },
    from,
    to,
  });

  const heelSign: 1 | -1 = goofy ? 1 : -1;
  const padTop: Measure = MEASURE.plus(thickness, padHeight);
  const halfBack: Measure = MEASURE.times(0.5, backThickness);
  const heelX: Measure = MEASURE.times(heelSign, MEASURE.less(MEASURE.times(0.5, waist), halfBack));

  const deckSolids: Record<string, IStandingBodies.Solid> = {
    deck: {
      material: "composite",
      color: colors.deck,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          section(MEASURE.times(-1, half), tip, rise),
          section(MEASURE.times(-1, run), hip, 0),
          section(MEASURE.times(-0.5, run), halfway, 0),
          section(0, waist, 0),
          section(MEASURE.times(0.5, run), halfway, 0),
          section(run, hip, 0),
          section(half, tip, rise),
        ],
      },
    },
  };

  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const deckSites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, thickness, 0],
      surface: { type: "rectangle", width: waist, depth: MEASURE.times(2, run) },
    },
    leftEdge: {
      at: [MEASURE.times(-0.5, waist), 0, 0],
      surface: { type: "point" },
    },
    rightEdge: {
      at: [MEASURE.times(0.5, waist), 0, 0],
      surface: { type: "point" },
    },
  };

  for (const { side, name, z } of [
    { side: "front", name: "frontBinding", z: MEASURE.times(-0.5, stance) },
    { side: "rear", name: "rearBinding", z: MEASURE.times(0.5, stance) },
  ] as const) {
    deckSolids[name] = {
      material: "plastic",
      color: colors.pads,
      weight: { type: "allocated" },
      shape: { type: "box", width: waist, height: padHeight, depth: padDepth },
      at: [0, MEASURE.plus(thickness, MEASURE.times(0.5, padHeight)), z],
      drawing: dressOf(SPORT_DRESSES.snowboard, name),
    };
    deckSolids[`${side}Highback`] = {
      material: "plastic",
      color: colors.straps,
      weight: { type: "allocated" },
      shape: { type: "box", width: backThickness, height: backHeight, depth: padDepth },
      at: [heelX, MEASURE.plus(padTop, MEASURE.times(0.5, backHeight)), z],
      drawing: dressOf(SPORT_DRESSES.snowboard, `${side}-highback`),
    };
    deckSites[name] = {
      at: [0, padTop, z],
      surface: { type: "rectangle", width: waist, depth: padDepth },
    };
    const strapBody: string = `${side}StrapBody`;
    bodies[strapBody] = {
      solids: {
        strap: {
          material: "plastic",
          color: colors.straps,
          weight: { type: "allocated" },
          shape: {
            type: "extrusion",
            outer: [arch(0, 0, 180), arch(strapThickness, 180, 0)],
            depth: strapWidth,
          },
          at: [0, padTop, z],
          turn: turnedFrame("y", 90),
        },
      },
    };
    joints[`${side}Strap`] = {
      type: "hinge",
      parent: "deck",
      child: strapBody,
      at: [0, padTop, MEASURE.plus(z, MEASURE.times(0.5, padDepth))],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [0, opening],
    };
  }

  return declareStandingBodies({
    base: "deck",
    bodies: {
      deck: { solids: deckSolids, sites: deckSites },
      ...bodies,
    },
    joints,
    exports: {
      controls: {
        frontBuckle: { channel: "frontBuckle" },
        rearBuckle: { channel: "rearBuckle" },
      },
    },
    rig: {
      channels: [releaseChannel("frontBuckle"), releaseChannel("rearBuckle")],
      couplings: [
        shutUntil("frontStrap", "frontBuckle", 0),
        shutUntil("rearStrap", "rearBuckle", 0),
      ],
    },
    totalKg: massKg,
  });
}
