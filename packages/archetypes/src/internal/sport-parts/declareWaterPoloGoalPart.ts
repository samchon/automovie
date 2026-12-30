import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { WATER_POLO_GOAL_BANDS } from "../field-and-court/WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_BUILD } from "../field-and-court/WATER_POLO_GOAL_BUILD";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { declareNettedGoal } from "./declareNettedGoal";
import { dressOf } from "./dressOf";
import { netSlope } from "./netSlope";

type Measure = IStandingBodies.Measure;

/**
 * A floating water polo goal at the waterline `y = 0` facing `+Z`, with square posts and
 * crossbar, side foam floats, rear stays and net panels.
 */
export function declareWaterPoloGoalPart(
  input: AutoMovieArchetypeWaterPoloGoal.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? WATER_POLO_GOAL_BANDS.width!.value;
  const height: Measure = input.height ?? WATER_POLO_GOAL_BANDS.height!.value;
  const bar: Measure = input.bar ?? WATER_POLO_GOAL_BANDS.bar!.value;
  const depth: Measure = input.depth ?? 0.55;
  const massKg: Measure = input.massKg ?? 35;
  const build = {
    ...WATER_POLO_GOAL_BUILD,
    ...input.build,
    float: { ...WATER_POLO_GOAL_BUILD.float, ...input.build?.float },
    stay: { ...WATER_POLO_GOAL_BUILD.stay, ...input.build?.stay },
  };
  const colors = { ...COURT_COLORS.waterPoloGoal, ...input.colors };
  const dress = (piece: string) => dressOf(COURT_DRESSES.waterPoloGoal, piece);

  const halfBar: Measure = M.times(0.5, bar);
  const postX: Measure = M.plus(M.times(0.5, width), halfBar);
  const negPostX: Measure = M.times(-1, postX);
  const crownY: Measure = M.plus(height, halfBar);
  const span: Measure = M.plus(width, M.times(2, bar));
  const behindZ: Measure = M.times(-1, bar);
  const backZ: Measure = M.times(-1, depth);
  const floatDepth: Measure = M.plus(depth, bar);
  const floatZ: Measure = M.times(-0.5, depth);
  const buoy = build.float;
  const stay = build.stay;
  const twine: Measure = M.times(2, build.cord);

  const drop: Measure = M.less(height, build.rear);
  const run: Measure = M.less(depth, bar);
  const topSlope: Measure = { dimension: "netLength" };
  const topTilt: Measure = { dimension: "netTilt" };

  const sideNetShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: bar, y: 0 },
      { x: depth, y: 0 },
      { x: depth, y: build.rear },
      { x: bar, y: height },
    ],
    depth: twine,
  };

  const solids: Record<string, IStandingBodies.Solid> = {
    crossbar: {
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: span, height: bar, depth: bar },
      at: [0, crownY, M.times(-1, halfBar)],
      drawing: dress("crossbar"),
    },
    rearRail: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([negPostX, build.rear, backZ], [postX, build.rear, backZ], stay.radius),
    },
    netTop: {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.times(2, postX), height: twine, depth: topSlope },
      at: [0, M.times(0.5, M.plus(height, build.rear)), M.times(-0.5, M.plus(bar, depth))],
      turn: turnedFrame("x", M.times(-1, topTilt)),
    },
    netBack: {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.times(2, postX), height: build.rear, depth: twine },
      at: [0, M.times(0.5, build.rear), backZ],
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const px: Measure = M.times(side, postX);
    solids[`post-${name}`] = {
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: bar, height, depth: bar },
      at: [px, M.times(0.5, height), M.times(-1, halfBar)],
      drawing: dress(`post-${name}`),
    };
    solids[`float-${name}`] = {
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: { type: "box", width: buoy.width, height: buoy.height, depth: floatDepth },
      at: [M.plus(px, M.times(side, buoy.out)), M.times(-1, buoy.sink), floatZ],
      drawing: dress(`float-${name}`),
    };
    solids[`topStay-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([px, crownY, behindZ], [px, build.rear, backZ], stay.radius),
    };
    solids[`rearStay-${name}`] = {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([px, stay.foot, backZ], [px, build.rear, backZ], stay.radius),
    };
    solids[`net-${name}`] = {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      shape: sideNetShape,
      at: [px, 0, 0],
      turn: turnedFrame("y", 90),
    };
  }

  const sites: Record<string, IStandingBodies.ISite> = {
    mouth: {
      at: [0, 0, 0],
      width,
      height,
      surface: { type: "point" },
    },
  };

  const { mesh } = input;
  if (input.hemEdges === true || mesh !== undefined) {
    const deep: Measure = M.times(4, stay.radius);
    sites["hemCrossbar"] = {
      at: [0, height, behindZ],
      surface: { type: "rectangle", width: M.times(2, postX), depth: deep },
    };
    sites["hemRail"] = {
      at: [0, build.rear, backZ],
      surface: { type: "rectangle", width: M.times(2, postX), depth: deep },
    };
    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px: Measure = M.times(side, postX);
      sites[`hemPost${label}`] = {
        at: [px, M.times(0.5, height), behindZ],
        surface: { type: "rectangle", width: deep, depth: height },
      };
      sites[`hemTop${label}`] = {
        at: [px, M.times(0.5, M.plus(height, build.rear)), M.times(-0.5, M.plus(bar, depth))],
        surface: { type: "rectangle", width: deep, depth: topSlope },
      };
      sites[`hemRear${label}`] = {
        at: [px, M.times(0.5, build.rear), backZ],
        surface: { type: "rectangle", width: deep, depth: build.rear },
      };
    }
  }

  const side = (name: "Left" | "Right") => ({
    along: "y" as const,
    undo: turnedFrame("y", -90),
    hems: {
      [`hemPost${name}`]: [bar, M.times(0.5, height), 0],
      [`hemTop${name}`]: [M.times(0.5, M.plus(bar, depth)), M.times(0.5, M.plus(height, build.rear)), 0],
      [`hemRear${name}`]: [depth, M.times(0.5, build.rear), 0],
    } as const,
  });
  const wing = (x: Measure) => [
    [x, 0, behindZ], [x, 0, backZ], [x, height, behindZ], [x, build.rear, backZ],
  ] as const;
  const goal = declareNettedGoal({
    solids, sites, totalKg: massKg,
    netting: {
      twine,
      across: { gaps: build.columns },
      down: { gaps: build.rows },
      panels: {
        "net-left": wing(postX),
        "net-right": wing(negPostX),
        netTop: [
          [negPostX, height, behindZ], [postX, height, behindZ],
          [negPostX, build.rear, backZ], [postX, build.rear, backZ],
        ],
        netBack: [
          [negPostX, 0, backZ], [postX, 0, backZ],
          [negPostX, build.rear, backZ], [postX, build.rear, backZ],
        ],
      },
    },
  }, mesh === undefined ? undefined : {
    mesh, twine, pitch: mesh.pitch,
    panels: {
      "net-left": side("Left"),
      "net-right": side("Right"),
      netTop: {
        along: "z",
        undo: turnedFrame("x", topTilt),
        hems: {
          hemCrossbar: [0, 0, M.times(0.5, topSlope)],
          hemRail: [0, 0, M.times(-0.5, topSlope)],
          hemTopLeft: [postX, 0, 0],
          hemTopRight: [negPostX, 0, 0],
        },
      },
      netBack: {
        along: "y",
        hems: {
          hemRail: [0, M.times(0.5, build.rear), 0],
          hemRearLeft: [postX, 0, 0],
          hemRearRight: [negPostX, 0, 0],
        },
      },
    },
  });
  return passedOn(goal, netSlope(run, drop));
}
