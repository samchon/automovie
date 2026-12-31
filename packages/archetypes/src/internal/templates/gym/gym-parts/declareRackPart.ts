import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeRack } from "../../../../templates/gym/AutoMovieArchetypeRack";
import { MEASURE } from "../authored-measures/MEASURE";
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
    hole = MEASURE.times(HOLE_SHARE, pitch),
    front = RACK_REFERENCE.front,
    rear = RACK_REFERENCE.rear,
    safety,
  } = input;
  const pins = { dimension: "{pin.count}" };
  const pin: Measure = input.pin ?? { function: "floor", of: MEASURE.times(0.5, MEASURE.less(pins, 1)) };
  const count = { name: "pins", value: stated, least: 1, reason: "The hooks hang in a hole." };
  const colors = { ...LOAD_COLORS.rack, ...input.colors };
  const dress = (piece: string) => dressOf(LOAD_DRESSES.rack, piece);

  const halfPost: Measure = MEASURE.times(0.5, post);
  const halfWidth: Measure = MEASURE.times(0.5, width);
  const barRadius: Measure = MEASURE.times(0.5, barDiameter);
  const bore: Measure = MEASURE.times(0.5, hole);
  const rest: Measure = MEASURE.plus(lowest, MEASURE.times(pitch, pin));
  const highest: Measure = MEASURE.plus(lowest, MEASURE.times(MEASURE.less(pins, 1), pitch));
  const hookCenterY: Measure = MEASURE.less(MEASURE.less(rest, barRadius), MEASURE.times(0.5, lip));
  const hookCenterZ: Measure = MEASURE.times(-1, MEASURE.plus(halfPost, MEASURE.times(0.5, hook)));

  const holes = [[
    {
      center: {
        x: 0,
        y: MEASURE.less(
          MEASURE.plus(lowest, MEASURE.times({ dimension: "{pin}" }, pitch)),
          MEASURE.plus(barRadius, MEASURE.times(0.5, lip)),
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
      { x: MEASURE.times(-1, halfPost), y: 0 },
      { x: halfPost, y: 0 },
      { x: halfPost, y: height },
      { x: MEASURE.times(-1, halfPost), y: height },
    ],
    depth: post,
  };

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    tie: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: MEASURE.less(width, post), height: post, depth: post },
      at: [0, halfPost, MEASURE.plus(halfPost, MEASURE.less(rear, halfPost))],
      drawing: dress("tie"),
    },
  };
  const hookSolids: Record<string, IStandingBodies.Solid> = {};

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const ux: Measure = MEASURE.times(side, halfWidth);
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
      at: [ux, halfPost, MEASURE.times(-1, MEASURE.plus(halfPost, MEASURE.times(0.5, front)))],
      drawing: dress(`foot-front-${name}`),
    };
    frameSolids[`foot-rear-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: post, depth: rear },
      at: [ux, halfPost, MEASURE.plus(halfPost, MEASURE.times(0.5, rear))],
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
          MEASURE.less(safety.height, MEASURE.times(0.5, safety.thickness)),
          MEASURE.times(-1, MEASURE.plus(halfPost, MEASURE.times(0.5, safety.reach))),
        ],
        drawing: dress(`safety-${name}`),
      };
    }
  }

  const frameSites: Record<string, IStandingBodies.ISite> = {};
  if (safety !== undefined) {
    frameSites["safety"] = {
      at: [0, safety.height, MEASURE.times(-1, MEASURE.plus(halfPost, MEASURE.times(0.5, safety.reach)))],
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
  const at = [0, rest, MEASURE.times(-1, halfPost)] as const;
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
                from: AutoMovieArchetypePart.ref("frame", "joint/pin"), to: AutoMovieArchetypePart.ref("hooks", "joint/pin"),
                range: [MEASURE.less(lowest, rest), MEASURE.less(highest, rest)],
              },
            },
            controls: { pin: { joint: "pin" } },
          },
        }],
      },
    }],
  };
}
