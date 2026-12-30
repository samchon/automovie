import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import { RACK_PIN_COUNT } from "../load-models/RACK_PIN_COUNT";
import { RACK_REFERENCE } from "../load-models/RACK_REFERENCE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { layBody } from "../part-templates/layBody";
import { placedPort } from "../part-templates/placedPort";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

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
    pins: stated = RACK_PIN_COUNT,
    hole = M.times(HOLE_SHARE, pitch),
    front = RACK_REFERENCE.front,
    rear = RACK_REFERENCE.rear,
    safety,
  } = input;
  const pins = { dimension: "{pin.count}" };
  const pin: Measure = input.pin ?? { function: "floor", of: M.times(0.5, M.less(pins, 1)) };
  const count = { name: "pins", value: stated, least: 1, reason: "The hooks hang in a hole." };
  const colors = { ...LOAD_COLORS.rack, ...input.colors };
  const dress = (piece: string) => dressOf(LOAD_DRESSES.rack, piece);

  const halfPost: Measure = M.times(0.5, post);
  const halfWidth: Measure = M.times(0.5, width);
  const barRadius: Measure = M.times(0.5, barDiameter);
  const bore: Measure = M.times(0.5, hole);
  const rest: Measure = M.plus(lowest, M.times(pitch, pin));
  const highest: Measure = M.plus(lowest, M.times(M.less(pins, 1), pitch));
  const hookCenterY: Measure = M.less(M.less(rest, barRadius), M.times(0.5, lip));
  const hookCenterZ: Measure = M.times(-1, M.plus(halfPost, M.times(0.5, hook)));

  const holes = [[
    {
      center: {
        x: 0,
        y: M.less(
          M.plus(lowest, M.times({ dimension: "{pin}" }, pitch)),
          M.plus(barRadius, M.times(0.5, lip)),
        ),
      },
      radii: { x: bore, y: bore },
      from: 0,
      to: 360,
    },
  ]];

  const uprightShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: M.times(-1, halfPost), y: 0 },
      { x: halfPost, y: 0 },
      { x: halfPost, y: height },
      { x: M.times(-1, halfPost), y: height },
    ],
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
  const frame = declareStandingBodies({
    base: "frame",
    bodies: { frame: { solids: frameSolids, sites: frameSites } },
    totalKg: massKg,
  });
  const hooks = {
    solids: hookSolids,
    sites: { rest: {
      at: [0, rest, hookCenterZ],
      surface: { type: "rectangle", width, depth: hook },
    } },
  } satisfies IStandingBodies.IBody;
  const fixed = layBody("frame", hooks, {});
  const { frame: _frame, ...pieces } = fixed.uses;
  const at = [0, rest, M.times(-1, halfPost)] as const;
  const slide = layBody("hooks", hooks, {
    "joint/pin": placedPort({ at, turn: PART_FRAMES.IDENTITY, accepts: "base" }),
  });
  return {
    ...frame,
    groups: [{
      index: "pin", count,
      each: { childHoles: { "frame/upright-left": holes, "frame/upright-right": holes } },
      atFirst: {
        // One position fixes the hooks to the frame. A second permits a slide.
        groups: [{
          index: "travel", count, extra: -1,
          empty: {
            uses: pieces, joins: fixed.joins, ports: fixed.ports, sites: fixed.sites,
            childPorts: { frame: fixed.framePorts },
            childSites: { frame: fixed.frameSites },
          },
          atFirst: {
            uses: slide.uses, ports: slide.ports, sites: slide.sites,
            childPorts: { frame: { "joint/pin": placedPort({ at, turn: PART_FRAMES.IDENTITY }) } },
            joins: {
              ...slide.joins,
              pin: {
                type: "slide",
                from: A.ref("frame", "joint/pin"), to: A.ref("hooks", "joint/pin"),
                range: [M.less(lowest, rest), M.less(highest, rest)],
              },
            },
            controls: { pin: { joint: "pin" } },
          },
        }],
      },
    }],
  };
}
