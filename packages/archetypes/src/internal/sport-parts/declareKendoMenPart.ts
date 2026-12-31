import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { KENDO_MEN_REFERENCE } from "../sport-implements/KENDO_MEN_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * The men, the helmet of kendo armour, with padded dome shell, face grille, hinged shoulder
 * flaps (`liftLeft`, `liftRight`), and hinged throat flap (`throat`).
 */
export function declareKendoMenPart(
  input: AutoMovieArchetypeKendoMen.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 0.24;
  const height: Measure = input.height ?? 0.3;
  const depth: Measure = input.depth ?? 0.26;
  const pad: Measure = input.padThickness ?? 0.02;
  const crown: Measure = input.crownHeight ?? MEASURE.times(0.4, height);
  const grilleHeight: Measure = input.grilleHeight ?? MEASURE.times(0.4, height);
  const bulge: Measure = input.grilleBulge ?? MEASURE.times(0.15, depth);
  const barDiameter: Measure = input.barDiameter ?? KENDO_MEN_REFERENCE.barDiameter;
  const throatWidth: Measure = input.throatWidth ?? MEASURE.times(0.4, width);
  const throatSwing: Measure = input.throatSwing ?? KENDO_MEN_REFERENCE.throatSwing;
  const shoulderLength: Measure = input.shoulderLength ?? MEASURE.times(2 / 3, height);
  const shoulderDepth: Measure = input.shoulderDepth ?? MEASURE.times(0.4, depth);
  const shoulderSpread: Measure = input.shoulderSpread ?? KENDO_MEN_REFERENCE.shoulderSpread;
  const shoulderSwing: Measure = input.shoulderSwing ?? KENDO_MEN_REFERENCE.shoulderSwing;
  const stated: number = input.bars ?? 14;
  const bars = { dimension: "{bar.count}" };
  const massKg: Measure = input.massKg ?? 1.2;
  const colors = { ...SPORT_COLORS.kendoMen, ...input.colors };

  const bar: Measure = MEASURE.times(0.5, barDiameter);
  const brow: Measure = MEASURE.less(height, crown);
  const chin: Measure = MEASURE.less(brow, grilleHeight);
  const middle: Measure = MEASURE.times(-0.5, bulge);
  const front: Measure = MEASURE.less(MEASURE.times(0.5, depth), bar);
  const beside: Measure = MEASURE.less(MEASURE.times(0.5, width), bar);
  const step: Measure = MEASURE.times(MEASURE.over(1, bars), grilleHeight);
  const throatHeight: Measure = MEASURE.less(chin, bar);

  const shellSolids: Record<string, IStandingBodies.Solid> = {
    shell: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: {
        type: "dome",
        radii: {
          x: MEASURE.times(0.5, width),
          y: crown,
          z: MEASURE.times(0.5, MEASURE.less(depth, bulge)),
        },
        wall: pad,
        latitude: { from: 0, to: 90 },
      },
      at: [0, brow, middle],
    },
    sideBarLeft: {
      material: "steel",
      color: colors.grille,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: bar,
        from: { part: null, offset: { x: beside, y: chin, z: middle } },
        to: { part: null, offset: { x: beside, y: brow, z: middle } },
      },
      drawing: dressOf(SPORT_DRESSES.kendoMen, "sideBarLeft"),
    },
    sideBarRight: {
      material: "steel",
      color: colors.grille,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: bar,
        from: { part: null, offset: { x: MEASURE.times(-1, beside), y: chin, z: middle } },
        to: { part: null, offset: { x: MEASURE.times(-1, beside), y: brow, z: middle } },
      },
      drawing: dressOf(SPORT_DRESSES.kendoMen, "sideBarRight"),
    },
  };
  const middleBar: IStandingBodies.Solid = {
      material: "steel",
      color: colors.grille,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: bar,
        from: { part: null, offset: { y: chin, z: front } },
        to: { part: null, offset: { y: MEASURE.less(brow, step), z: front } },
      },
      drawing: dressOf(SPORT_DRESSES.kendoMen, "middleBar"),
  };
  const grille: IStandingBodies.Solid = {
    material: "steel",
    color: colors.grille,
    weight: { type: "allocated" },
    shape: {
      type: "path",
      radius: bar,
      points: [
        {
          center: { x: 0, y: 0 },
          radii: { x: beside, y: MEASURE.less(front, middle) },
          from: 0,
          to: 180,
        },
      ],
    },
    at: [0, MEASURE.plus(chin, MEASURE.times({ dimension: "{bar}" }, step)), middle],
    turn: PART_FRAMES.Y_TO_POS_Z,
  };

  const bodies: Record<string, IStandingBodies.IBody> = {
    men: {
      solids: shellSolids,
      solidGroups: [{
        index: "bar",
        count: { name: "bars", value: stated, least: 2, reason: "The central upright joins two bars." },
        atFirst: { middleBar },
        solids: { "grille{bar}": grille },
      }],
      sites: {
        wear: {
          at: [0, MEASURE.less(height, pad), middle],
          turn: PART_FRAMES.Y_TO_NEG_Y,
          surface: { type: "point" },
        },
        men: {
          at: [0, height, middle],
          surface: { type: "point" },
        },
      },
    },
    throatFlap: {
      solids: {
        throatFlap: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: throatWidth, height: throatHeight, depth: pad },
          at: [0, MEASURE.times(0.5, throatHeight), MEASURE.less(MEASURE.times(0.5, depth), MEASURE.times(0.5, pad))],
          drawing: dressOf(SPORT_DRESSES.kendoMen, "throatFlap"),
        },
      },
      sites: {
        tsuki: {
          at: [0, MEASURE.times(0.5, throatHeight), MEASURE.times(0.5, depth)],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "rectangle", width: throatWidth, depth: throatHeight },
        },
      },
    },
  };

  const joints: Record<string, IStandingBodies.IJoint> = {
    throat: {
      type: "hinge",
      parent: "men",
      child: "throatFlap",
      at: [0, throatHeight, MEASURE.less(MEASURE.times(0.5, depth), pad)],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [0, throatSwing],
    },
  };

  for (const { name, side } of [
    { name: "Left", side: 1 },
    { name: "Right", side: -1 },
  ] as const) {
    const hingeX: Measure = MEASURE.times(MEASURE.times(side, 0.5), width);
    const hingeZ: Measure = MEASURE.less(middle, bar);
    const angle: Measure = MEASURE.times(side, shoulderSpread);
    bodies[`shoulder${name}`] = {
      solids: {
        flap: {
          material: "fabric",
          color: colors.pad,
          weight: { type: "allocated" },
          shape: { type: "box", width: pad, height: shoulderLength, depth: shoulderDepth },
          origin: [
            MEASURE.times(MEASURE.times(side, 0.5), pad),
            MEASURE.times(0.5, shoulderLength),
            MEASURE.times(0.5, shoulderDepth),
          ],
          at: [hingeX, brow, hingeZ],
          turn: turnedFrame("z", angle),
          drawing: dressOf(SPORT_DRESSES.kendoMen, `shoulder${name}`),
        },
      },
    };
    joints[`lift${name}`] = {
      type: "hinge",
      parent: "men",
      child: `shoulder${name}`,
      at: [hingeX, brow, hingeZ],
      turn: side > 0 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
      range: [MEASURE.times(-1, shoulderSpread), shoulderSwing],
    };
  }

  return declareStandingBodies({
    base: "men",
    bodies,
    joints,
    totalKg: massKg,
    ...(input.pressed !== undefined
      ? { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }
      : {}),
  });
}
