import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { builtCount } from "../authored-measures/builtCount";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import { RACK_REFERENCE } from "../load-models/RACK_REFERENCE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

const DEFAULT_PINS: number = 29;
const HOLE_SHARE: number = 0.6;

/**
 * A squat rack standing on the floor: two bored uprights on front and rear feet tied behind,
 * with adjustable J-hooks reaching toward `-Z` and optional safety arms below them.
 */
export function declareRackPart(
  input: AutoMovieArchetypeRack.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    width = 1.1,
    height = 2,
    post = 0.06,
    hook = 0.08,
    lip = 0.02,
    barDiameter = 0.028,
    massKg = 54,
    lowest = RACK_REFERENCE.lowest,
    pitch = RACK_REFERENCE.pitch,
    pins: stated = DEFAULT_PINS,
    hole = M.times(HOLE_SHARE, pitch),
    front = RACK_REFERENCE.front,
    rear = RACK_REFERENCE.rear,
    safety,
  } = input;
  const pins: number = builtCount(stated, 1);
  const pin: Measure = input.pin ?? Math.floor((pins - 1) / 2);
  const counts = { pins: { count: stated, least: 1, reason: "The hooks hang in a hole." } };
  const colors = { ...LOAD_COLORS.rack, ...input.colors };
  const dress = (piece: string) => dressOf(LOAD_DRESSES.rack, piece);

  const halfPost: Measure = M.times(0.5, post);
  const halfWidth: Measure = M.times(0.5, width);
  const barRadius: Measure = M.times(0.5, barDiameter);
  const bore: Measure = M.times(0.5, hole);
  const rest: Measure = M.plus(lowest, M.times(pitch, pin));
  const highest: Measure = M.plus(lowest, M.times(pins - 1, pitch));
  const hookCenterY: Measure = M.less(M.less(rest, barRadius), M.times(0.5, lip));
  const hookCenterZ: Measure = M.times(-1, M.plus(halfPost, M.times(0.5, hook)));

  const holes = Array.from({ length: pins }, (_, index) => [
    {
      center: {
        x: 0,
        y: M.less(
          M.plus(lowest, M.times(index, pitch)),
          M.plus(barRadius, M.times(0.5, lip)),
        ),
      },
      radii: { x: bore, y: bore },
      from: 0,
      to: 360,
    },
  ]);

  const uprightShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: M.times(-1, halfPost), y: 0 },
      { x: halfPost, y: 0 },
      { x: halfPost, y: height },
      { x: M.times(-1, halfPost), y: height },
    ],
    holes,
    depth: post,
  };

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    tie: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.less(width, post), height: post, depth: post },
      at: [0, halfPost, M.plus(halfPost, M.less(rear, halfPost))],
      drawing: dress("tie"),
    },
  };
  const hookSolids: Record<string, IStandingBodies.Solid> = {};

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const ux: Measure = M.times(side, halfWidth);
    // Bored uprights keep their cut pin holes as a holed extrusion without workedEdge.
    frameSolids[`upright-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: uprightShape,
      at: [ux, 0, 0],
    };
    frameSolids[`foot-front-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: post, depth: front },
      at: [ux, halfPost, M.times(-1, M.plus(halfPost, M.times(0.5, front)))],
      drawing: dress(`foot-front-${name}`),
    };
    frameSolids[`foot-rear-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: post, depth: rear },
      at: [ux, halfPost, M.plus(halfPost, M.times(0.5, rear))],
      drawing: dress(`foot-rear-${name}`),
    };
    hookSolids[`hook-${name}`] = {
      material: "steel",
      color: colors.metal,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: lip, depth: hook },
      at: [ux, hookCenterY, hookCenterZ],
      drawing: dress(`hook-${name}`),
    };
    if (safety !== undefined) {
      frameSolids[`safety-${name}`] = {
        material: "steel",
        color: colors.metal,
        weight: { type: "allocated" },
        shape: {
          type: "box",
          width: post,
          height: safety.thickness,
          depth: safety.reach,
        },
        at: [
          ux,
          M.less(safety.height, M.times(0.5, safety.thickness)),
          M.times(-1, M.plus(halfPost, M.times(0.5, safety.reach))),
        ],
        drawing: dress(`safety-${name}`),
      };
    }
  }

  const frameSites: Record<string, IStandingBodies.ISite> = {};
  if (safety !== undefined) {
    frameSites["safety"] = {
      at: [0, safety.height, M.times(-1, M.plus(halfPost, M.times(0.5, safety.reach)))],
      surface: { type: "rectangle", width, depth: safety.reach },
    };
  }
  if (pins === 0)
    return declareStandingBodies({
      base: "frame",
      bodies: { frame: { solids: frameSolids, sites: frameSites } },
      totalKg: massKg,
      counts,
    });
  const restSite: IStandingBodies.ISite = {
    at: [0, rest, hookCenterZ],
    surface: { type: "rectangle", width, depth: hook },
  };

  if (pins > 1) {
    return declareStandingBodies({
      base: "frame",
      bodies: {
        frame: { solids: frameSolids, sites: frameSites },
        hooks: { solids: hookSolids, sites: { rest: restSite } },
      },
      joints: {
        pin: {
          type: "slide",
          parent: "frame",
          child: "hooks",
          at: [0, rest, M.times(-1, halfPost)],
          turn: PART_FRAMES.IDENTITY,
          range: [M.less(lowest, rest), M.less(highest, rest)],
        },
      },
      totalKg: massKg,
      counts,
    });
  }

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: { ...frameSolids, ...hookSolids },
        sites: { ...frameSites, rest: restSite },
      },
    },
    totalKg: massKg,
    counts,
  });
}
