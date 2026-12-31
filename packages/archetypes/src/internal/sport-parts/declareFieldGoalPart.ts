import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { FIELD_GOAL_BANDS } from "../field-and-court/FIELD_GOAL_BANDS";
import { FIELD_GOAL_FRAMES } from "../field-and-court/FIELD_GOAL_FRAMES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { declareNettedGoal } from "./declareNettedGoal";
import { dressOf } from "./dressOf";
import { netSlope } from "./netSlope";

type Measure = IStandingBodies.Measure;

const DEFAULT_MASS: Readonly<Record<AutoMovieArchetypeFieldGoal.Kind, number>> = {
  footballGoal: 100,
  fieldHockeyGoal: 50,
  iceHockeyGoal: 30,
  lacrosseGoal: 20,
  handballGoal: 30,
};

/**
 * A rectangular field, court or ice goal standing in the XY plane facing `+Z`, with round
 * pipe or square bar posts and crossbar, and optional rear net pocket on stays.
 */
export function declareFieldGoalPart(
  input: AutoMovieArchetypeFieldGoal.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeFieldGoal.Kind = input.kind ?? "footballGoal";
  const bands = FIELD_GOAL_BANDS[kind];
  const frameSpec = FIELD_GOAL_FRAMES[kind];
  const section: "round" | "square" = input.section ?? frameSpec.section;
  const round: boolean = section === "round";
  const width: Measure = input.width ?? bands.width!.value;
  const height: Measure = input.height ?? bands.height!.value;
  const bar: Measure = input.bar ?? bands.bar?.value ?? 0.05;
  const massKg: Measure = input.massKg ?? DEFAULT_MASS[kind];
  const pocket =
    input.pocket === null ? null : { ...frameSpec.pocket, ...input.pocket };

  const frameColor: string = input.colors?.frame ?? frameSpec.color;
  const pocketColors = { ...COURT_COLORS.goalPocket, ...input.colors };
  const dressRows = round ? COURT_DRESSES.roundGoal : COURT_DRESSES.squareGoal;
  const dress = (piece: string) => dressOf(dressRows, piece);

  const halfBar: Measure = MEASURE.times(0.5, bar);
  const postX: Measure = MEASURE.plus(MEASURE.times(0.5, width), halfBar);
  const crossY: Measure = MEASURE.plus(height, halfBar);
  const span: Measure = MEASURE.plus(width, MEASURE.times(2, bar));
  const halfHeight: Measure = MEASURE.times(0.5, height);

  const solids: Record<string, IStandingBodies.Solid> = round
    ? {
        postLeft: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          shape: roundRod(crossY, halfBar),
          at: [postX, 0, 0],
          drawing: dress("post-left"),
        },
        postRight: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          shape: roundRod(crossY, halfBar),
          at: [MEASURE.times(-1, postX), 0, 0],
          drawing: dress("post-right"),
        },
        crossbar: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          ...strutBetween([MEASURE.times(-1, postX), crossY, 0], [postX, crossY, 0], halfBar),
          drawing: dress("crossbar"),
        },
      }
    : {
        postLeft: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          shape: { type: "box", width: bar, height, depth: bar },
          at: [postX, halfHeight, 0],
          drawing: dress("post-left"),
        },
        postRight: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          shape: { type: "box", width: bar, height, depth: bar },
          at: [MEASURE.times(-1, postX), halfHeight, 0],
          drawing: dress("post-right"),
        },
        crossbar: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          shape: { type: "box", width: span, height: bar, depth: bar },
          at: [0, crossY, 0],
          drawing: dress("crossbar"),
        },
      };

  const sites: Record<string, IStandingBodies.ISite> = {
    crossbar: {
      at: [0, crossY, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "span", length: span, radius: halfBar },
      ...(round ? { holds: { turnX: { type: "open" } } } : {}),
    },
    leftPost: {
      at: [postX, halfHeight, 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: height, radius: halfBar },
      ...(round ? { holds: { turnX: { type: "open" } } } : {}),
    },
    rightPost: {
      at: [MEASURE.times(-1, postX), halfHeight, 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: height, radius: halfBar },
      ...(round ? { holds: { turnX: { type: "open" } } } : {}),
    },
    mouth: {
      at: [0, 0, 0],
      width,
      height,
      surface: { type: "point" },
    },
  };

  const frame = {
    solids, sites, totalKg: massKg,
    rig: { symmetries: [declareMirrorSymmetry([["leftPost", "rightPost"]])] },
  };
  if (pocket === null) return declareNettedGoal(frame);
  const { mesh } = input;
  const { base, crest, twine, stay } = pocket;
  const negPostX: Measure = MEASURE.times(-1, postX);
  const slope: Measure = { dimension: "netLength" };
  const rearTilt: Measure = { dimension: "netTilt" };
  const sideNetShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: 0, y: 0 },
      { x: base, y: 0 },
      { x: crest, y: height },
      { x: 0, y: height },
    ],
    depth: twine,
  };

  for (const [name, side] of [["Left", 1], ["Right", -1]] as const) {
    const px: Measure = MEASURE.times(side, postX);
    solids[`stayTop${name}`] = {
      material: "steel",
      color: pocketColors.stay,
      weight: { type: "allocated" },
      ...strutBetween([px, height, 0], [px, height, MEASURE.times(-1, crest)], stay),
    };
    solids[`stayRear${name}`] = {
      material: "steel",
      color: pocketColors.stay,
      weight: { type: "allocated" },
      ...strutBetween([px, stay, MEASURE.times(-1, base)], [px, height, MEASURE.times(-1, crest)], stay),
    };
    solids[`stayFoot${name}`] = {
      material: "steel",
      color: pocketColors.stay,
      weight: { type: "allocated" },
      ...strutBetween([px, stay, 0], [px, stay, MEASURE.times(-1, base)], stay),
    };
    solids[`net${name}`] = {
      material: "fabric",
      color: pocketColors.net,
      weight: { type: "allocated" },
      shape: sideNetShape,
      at: [px, 0, 0],
      turn: turnedFrame("y", 90),
    };
  }

  solids["stayCrest"] = {
    material: "steel",
    color: pocketColors.stay,
    weight: { type: "allocated" },
    ...strutBetween([negPostX, height, MEASURE.times(-1, crest)], [postX, height, MEASURE.times(-1, crest)], stay),
  };
  solids["stayFootRear"] = {
    material: "steel",
    color: pocketColors.stay,
    weight: { type: "allocated" },
    ...strutBetween([negPostX, stay, MEASURE.times(-1, base)], [postX, stay, MEASURE.times(-1, base)], stay),
  };
  solids["netTop"] = {
    material: "fabric",
    color: pocketColors.net,
    weight: { type: "allocated" },
    shape: { type: "box", width: MEASURE.times(2, postX), height: twine, depth: crest },
    at: [0, height, MEASURE.times(-0.5, crest)],
  };
  solids["netRear"] = {
    material: "fabric",
    color: pocketColors.net,
    weight: { type: "allocated" },
    shape: { type: "box", width: MEASURE.times(2, postX), height: slope, depth: twine },
    at: [0, halfHeight, MEASURE.times(-0.5, MEASURE.plus(base, crest))],
    turn: turnedFrame("x", rearTilt),
  };

  if (input.hemEdges === true || mesh !== undefined) {
    const deep: Measure = MEASURE.times(4, stay);
    sites["hemCrossbar"] = {
      at: [0, height, 0],
      surface: { type: "rectangle", width: MEASURE.times(2, postX), depth: deep },
    };
    sites["hemCrest"] = {
      at: [0, height, MEASURE.times(-1, crest)],
      surface: { type: "rectangle", width: MEASURE.times(2, postX), depth: deep },
    };
    sites["hemFoot"] = {
      at: [0, mesh === undefined ? MEASURE.times(0.5, twine) : 0, MEASURE.times(-1, base)],
      surface: { type: "rectangle", width: MEASURE.times(2, postX), depth: deep },
    };
    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px: Measure = MEASURE.times(side, postX);
      sites[`hemPost${label}`] = {
        at: [px, halfHeight, 0],
        surface: { type: "rectangle", width: deep, depth: height },
      };
      sites[`hemTop${label}`] = {
        at: [px, height, MEASURE.times(-0.5, crest)],
        surface: { type: "rectangle", width: deep, depth: crest },
      };
      sites[`hemRear${label}`] = {
        at: [px, halfHeight, MEASURE.times(-0.5, MEASURE.plus(base, crest))],
        surface: { type: "rectangle", width: deep, depth: slope },
      };
      sites[`hemSide${label}`] = {
        at: [px, mesh === undefined ? MEASURE.times(0.5, twine) : 0, MEASURE.times(-0.5, base)],
        surface: { type: "rectangle", width: deep, depth: base },
      };
    }
  }
  const side = (name: "Left" | "Right") => ({
    along: "y" as const,
    undo: turnedFrame("y", -90),
    hems: {
      [`hemPost${name}`]: [0, halfHeight, 0],
      [`hemTop${name}`]: [MEASURE.times(0.5, crest), height, 0],
      [`hemRear${name}`]: [MEASURE.times(0.5, MEASURE.plus(base, crest)), halfHeight, 0],
      [`hemSide${name}`]: [MEASURE.times(0.5, base), 0, 0],
    } as const,
  });
  const floorZ: Measure = MEASURE.times(-1, base);
  const crestZ: Measure = MEASURE.times(-1, crest);
  const wing = (x: Measure) => [
    [x, 0, 0], [x, 0, floorZ], [x, height, 0], [x, height, crestZ],
  ] as const;
  const goal = declareNettedGoal({
    ...frame,
    netting: {
      twine,
      across: { pitch: pocket.pitch },
      down: { pitch: pocket.pitch },
      panels: {
        netLeft: wing(postX),
        netRight: wing(negPostX),
        netTop: [
          [negPostX, height, 0], [postX, height, 0],
          [negPostX, height, crestZ], [postX, height, crestZ],
        ],
        netRear: [
          [negPostX, 0, floorZ], [postX, 0, floorZ],
          [negPostX, height, crestZ], [postX, height, crestZ],
        ],
      },
    },
  }, mesh === undefined ? undefined : {
    mesh, twine, pitch: pocket.pitch,
    panels: {
      netLeft: side("Left"),
      netRight: side("Right"),
      netTop: {
        along: "z",
        hems: {
          hemCrossbar: [0, 0, MEASURE.times(0.5, crest)],
          hemCrest: [0, 0, MEASURE.times(-0.5, crest)],
          hemTopLeft: [postX, 0, 0],
          hemTopRight: [negPostX, 0, 0],
        },
      },
      netRear: {
        along: "y",
        undo: turnedFrame("x", MEASURE.times(-1, rearTilt)),
        hems: {
          hemCrest: [0, MEASURE.times(0.5, slope), 0],
          hemFoot: [0, MEASURE.times(-0.5, slope), 0],
          hemRearLeft: [postX, 0, 0],
          hemRearRight: [negPostX, 0, 0],
        },
      },
    },
  });
  return passedOn(goal, netSlope(height, MEASURE.less(base, crest)));
}
