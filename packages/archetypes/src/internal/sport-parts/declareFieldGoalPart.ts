import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { FIELD_GOAL_BANDS } from "../field-and-court/FIELD_GOAL_BANDS";
import { FIELD_GOAL_FRAMES } from "../field-and-court/FIELD_GOAL_FRAMES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "./dressOf";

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

  const halfBar: Measure = M.times(0.5, bar);
  const postX: Measure = M.plus(M.times(0.5, width), halfBar);
  const crossY: Measure = M.plus(height, halfBar);
  const span: Measure = M.plus(width, M.times(2, bar));
  const halfHeight: Measure = M.times(0.5, height);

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
          at: [M.times(-1, postX), 0, 0],
          drawing: dress("post-right"),
        },
        crossbar: {
          material: "steel",
          color: frameColor,
          weight: { type: "allocated" },
          ...strutBetween([M.times(-1, postX), crossY, 0], [postX, crossY, 0], halfBar),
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
          at: [M.times(-1, postX), halfHeight, 0],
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
      at: [M.times(-1, postX), halfHeight, 0],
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

  if (pocket !== null) {
    const { base, crest, twine, stay } = pocket;
    const negPostX: Measure = M.times(-1, postX);
    const lean: Measure = M.less(base, crest);
    const slope: Measure = M.root(M.plus(M.times(height, height), M.times(lean, lean)));
    const rearTilt: Measure = M.arctangent(M.over(lean, height));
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
      const px: Measure = M.times(side, postX);
      solids[`stayTop${name}`] = {
        material: "steel",
        color: pocketColors.stay,
        weight: { type: "allocated" },
        ...strutBetween([px, height, 0], [px, height, -crest], stay),
      };
      solids[`stayRear${name}`] = {
        material: "steel",
        color: pocketColors.stay,
        weight: { type: "allocated" },
        ...strutBetween([px, stay, -base], [px, height, -crest], stay),
      };
      solids[`stayFoot${name}`] = {
        material: "steel",
        color: pocketColors.stay,
        weight: { type: "allocated" },
        ...strutBetween([px, stay, 0], [px, stay, -base], stay),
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
      ...strutBetween([negPostX, height, -crest], [postX, height, -crest], stay),
    };
    solids["stayFootRear"] = {
      material: "steel",
      color: pocketColors.stay,
      weight: { type: "allocated" },
      ...strutBetween([negPostX, stay, -base], [postX, stay, -base], stay),
    };
    solids["netTop"] = {
      material: "fabric",
      color: pocketColors.net,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.times(2, postX), height: twine, depth: crest },
      at: [0, height, -0.5 * crest],
    };
    solids["netRear"] = {
      material: "fabric",
      color: pocketColors.net,
      weight: { type: "allocated" },
      shape: { type: "box", width: M.times(2, postX), height: slope, depth: twine },
      at: [0, halfHeight, -0.5 * (base + crest)],
      turn: turnedFrame("x", rearTilt),
    };

    if (input.hemEdges === true) {
      const deep: number = 4 * stay;
      sites["hemCrossbar"] = {
        at: [0, height, 0],
        surface: { type: "rectangle", width: M.times(2, postX), depth: deep },
      };
      sites["hemCrest"] = {
        at: [0, height, -crest],
        surface: { type: "rectangle", width: M.times(2, postX), depth: deep },
      };
      sites["hemFoot"] = {
        at: [0, 0.5 * twine, -base],
        surface: { type: "rectangle", width: M.times(2, postX), depth: deep },
      };
      for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
        const px: Measure = M.times(side, postX);
        sites[`hemPost${label}`] = {
          at: [px, halfHeight, 0],
          surface: { type: "rectangle", width: deep, depth: height },
        };
        sites[`hemTop${label}`] = {
          at: [px, height, -0.5 * crest],
          surface: { type: "rectangle", width: deep, depth: crest },
        };
        sites[`hemRear${label}`] = {
          at: [px, halfHeight, -0.5 * (base + crest)],
          surface: { type: "rectangle", width: deep, depth: slope },
        };
        sites[`hemSide${label}`] = {
          at: [px, 0.5 * twine, -0.5 * base],
          surface: { type: "rectangle", width: deep, depth: base },
        };
      }
    }
  }

  return declareStandingBodies({
    base: "goal",
    bodies: {
      goal: { solids, sites },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftPost", "rightPost"]])],
    },
  });
}
