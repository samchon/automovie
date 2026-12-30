import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { specimenPart } from "../gym-parts/specimenPart";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { SURFBOARD_COLORS } from "../wearable-geometry/SURFBOARD_COLORS";
import { SURFBOARD_FIN_REFERENCE } from "../wearable-geometry/SURFBOARD_FIN_REFERENCE";
import { SURFBOARD_MODELS } from "../wearable-geometry/SURFBOARD_MODELS";
import { SURFBOARD_REFERENCE } from "../wearable-geometry/SURFBOARD_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A shortboard lying flat on `y = 0` with its nose toward `-Z`, chamfered rails, optional
 * rider stance/push/prone sites, and optional tail fins.
 */
export function declareSurfboardPart(
  input: AutoMovieArchetypeSurfboard.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.palmAhead !== undefined || input.palmSpacing !== undefined)
    return specimenPart<"palmAhead" | "palmSpacing">(
      "surfboardPalms",
      { palmAhead: "m", palmSpacing: "m" },
      input,
      (palms) => sizedBoard({ ...input, ...palms }),
    );
  return sizedBoard(input);
}

function sizedBoard(input: AutoMovieArchetypeSurfboard.IPartParams): IAutoMoviePartAssembly {
  if (input.model === "specimen")
    return specimenPart<"length" | "width" | "thickness">(
      "surfboard",
      { length: "m", width: "m", thickness: "m" },
      input,
      (sizes) => buildBoard(input, sizes),
    );
  const model = SURFBOARD_MODELS[input.model ?? "6'0"];
  return buildBoard(input, {
    length: input.length ?? model.length,
    width: input.width ?? model.width,
    thickness: input.thickness ?? model.thickness,
  });
}

function buildBoard(
  input: AutoMovieArchetypeSurfboard.IPartParams,
  { length, width, thickness }: Readonly<Record<"length" | "width" | "thickness", Measure>>,
): IAutoMoviePartAssembly {
  const fins: AutoMovieArchetypeSurfboard.Fins = input.fins ?? "none";
  const massKg: Measure = input.massKg ?? 3;

  const deckLength: Measure = input.deckLength ?? M.times(0.5, length);
  const deckWidth: Measure = input.deckWidth ?? M.times(0.8, width);
  const frontWidth: Measure = input.frontWidth ?? M.times(0.9, width);
  const rearWidth: Measure = input.rearWidth ?? M.times(0.93, width);
  const gauge: Measure = input.gauge ?? SURFBOARD_REFERENCE.gauge;
  const noseWidth: Measure = input.noseWidth ?? M.times(0.61, width);
  const tailWidth: Measure = input.tailWidth ?? M.times(0.76, width);
  const tipWidth: Measure = input.tipWidth ?? M.times(0.08, width);
  const tailBlock: Measure = input.tailBlock ?? M.times(0.3, width);
  const tipThickness: Measure = input.tipThickness ?? M.times(0.35, thickness);
  const gaugeThickness: Measure =
    input.gaugeThickness ?? M.times(0.5, M.plus(thickness, tipThickness));
  const noseRise: Measure = input.noseRise ?? M.times(0.023, length);
  const noseRocker: Measure = input.noseRocker ?? M.times(0.07, length);
  const tailRise: Measure = input.tailRise ?? M.times(0.009, length);
  const tailRocker: Measure = input.tailRocker ?? M.times(0.031, length);
  const railRound: Measure = input.railRound ?? M.times(0.3, thickness);
  const gaugeRound: Measure = input.gaugeRound ?? M.times(0.3, gaugeThickness);
  const tipRound: Measure = input.tipRound ?? M.times(0.3, tipThickness);
  const footLength: Measure = input.footLength ?? SURFBOARD_REFERENCE.footLength;
  const palmLength: Measure = input.palmLength ?? M.times(0.15, length);
  const palmWidth: Measure = input.palmWidth ?? M.times(0.18, width);
  const trunkLength: Measure = input.trunkLength ?? M.times(0.3, length);
  const colors = { ...SURFBOARD_COLORS, ...input.colors };

  const level: Measure = M.times(0.5, deckLength);
  const end: Measure = M.times(0.5, length);
  const measured: Measure = M.less(end, gauge);

  const section = (
    z: Measure,
    across: Measure,
    rise: Measure,
    thick: Measure,
    cut: Measure,
  ) =>
    chamferedSection<string>("xy", z, M.times(0.5, across), M.times(0.5, thick), cut, {
      x: 0,
      other: M.plus(rise, M.times(0.5, thick)),
    });

  const solids: Record<string, IStandingBodies.Solid> = {
    board: {
      material: "composite",
      color: colors.board,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          section(M.times(-1, level), frontWidth, 0, thickness, railRound),
          section(0, width, 0, thickness, railRound),
          section(level, rearWidth, 0, thickness, railRound),
        ],
      },
      drawing: APPARATUS_DRESSES.sheetY,
    },
    nose: {
      material: "composite",
      color: colors.board,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          section(M.times(-1, end), tipWidth, noseRocker, tipThickness, tipRound),
          section(M.times(-1, measured), noseWidth, noseRise, gaugeThickness, gaugeRound),
          section(M.times(-1, level), frontWidth, 0, thickness, railRound),
        ],
      },
    },
    tail: {
      material: "composite",
      color: colors.board,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          section(level, rearWidth, 0, thickness, railRound),
          section(measured, tailWidth, tailRise, gaugeThickness, gaugeRound),
          section(end, tailBlock, tailRocker, tipThickness, tipRound),
        ],
      },
    },
  };

  let totalKg: Measure = massKg;
  if (fins !== "none") {
    const finHeight: Measure = input.finHeight ?? SURFBOARD_FIN_REFERENCE.finHeight;
    const finBase: Measure = input.finBase ?? SURFBOARD_FIN_REFERENCE.finBase;
    const finTip: Measure = input.finTip ?? SURFBOARD_FIN_REFERENCE.finTip;
    const finSweep: Measure = input.finSweep ?? SURFBOARD_FIN_REFERENCE.finSweep;
    const finThickness: Measure = input.finThickness ?? SURFBOARD_FIN_REFERENCE.finThickness;
    const finRoot: Measure = input.finRoot ?? SURFBOARD_FIN_REFERENCE.finRoot;
    const finInset: Measure = input.finInset ?? SURFBOARD_FIN_REFERENCE.finInset;
    const sideFinInset: Measure = input.sideFinInset ?? SURFBOARD_FIN_REFERENCE.sideFinInset;
    const sideFinSpacing: Measure = input.sideFinSpacing ?? SURFBOARD_FIN_REFERENCE.sideFinSpacing;
    const finMass: Measure = input.finMass ?? SURFBOARD_FIN_REFERENCE.finMass;
    const halfBase: Measure = M.times(0.5, finBase);

    const finShape: IStandingBodies.ISolid["shape"] = {
      type: "extrusion",
      outer: [
        { x: M.times(-1, halfBase), y: M.times(-1, finRoot) },
        { x: halfBase, y: M.times(-1, finRoot) },
        { x: halfBase, y: 0 },
        { x: M.plus(M.less(finSweep, halfBase), finTip), y: finHeight },
        { x: M.less(finSweep, halfBase), y: finHeight },
        { x: M.times(-1, halfBase), y: 0 },
      ],
      depth: finThickness,
    };

    const placements: { readonly id: string; readonly x: Measure; readonly inset: Measure }[] = [];
    if (fins === "single" || fins === "thruster") {
      placements.push({ id: "finMiddle", x: 0, inset: finInset });
    }
    if (fins === "side" || fins === "thruster") {
      placements.push(
        { id: "finLeft", x: M.times(-0.5, sideFinSpacing), inset: sideFinInset },
        { id: "finRight", x: M.times(0.5, sideFinSpacing), inset: sideFinInset },
      );
    }
    totalKg = M.plus(massKg, M.times(placements.length, finMass));
    for (const { id, x, inset } of placements) {
      const fz: Measure = M.less(M.less(end, inset), halfBase);
      solids[id] = {
        material: "composite",
        color: colors.fins,
        weight: { type: "measured", kg: finMass },
        shape: finShape,
        // Cast from below the board to the physical tail, including the rocker beyond the gauge.
        at: [x, M.times(-1, length), fz],
        mount: { solid: "tail", project: { type: "enter", toward: [0, 1, 0] } },
        turn: SITE_FRAMES.OUT_NEG_Y_ALONG_POS_Z,
        drawing: dressOf(SPORT_DRESSES.surfboard, "fin-middle"),
      };
    }
  }

  const sites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, thickness, 0],
      surface: { type: "rectangle", width: deckWidth, depth: deckLength },
    },
    rail: {
      at: [M.times(0.5, width), M.times(0.5, thickness), 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "span", length: deckLength, radius: M.times(0.5, thickness) },
    },
    leftRail: {
      at: [M.times(-0.5, width), railRound, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "span", length: deckLength, radius: railRound },
    },
    rightRail: {
      at: [M.times(0.5, width), railRound, 0],
      turn: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
      surface: { type: "span", length: deckLength, radius: railRound },
    },
  };

  if (input.proneBehind !== undefined) {
    sites["prone"] = {
      at: [0, thickness, input.proneBehind],
      surface: { type: "rectangle", width: deckWidth, depth: trunkLength },
    };
  }
  const { palmAhead, palmSpacing } = input;
  const hasPalms = palmAhead !== undefined && palmSpacing !== undefined;
  if (hasPalms) {
    sites["leftPush"] = {
      at: [M.times(-0.5, palmSpacing), thickness, M.times(-1, palmAhead)],
      surface: { type: "rectangle", width: palmWidth, depth: palmLength },
    };
    sites["rightPush"] = {
      at: [M.times(0.5, palmSpacing), thickness, M.times(-1, palmAhead)],
      surface: { type: "rectangle", width: palmWidth, depth: palmLength },
    };
  }
  if (input.frontFoot !== undefined) {
    sites["frontStance"] = {
      at: [0, thickness, M.times(-1, input.frontFoot)],
      surface: { type: "rectangle", width: deckWidth, depth: footLength },
    };
  }
  if (input.rearFoot !== undefined) {
    sites["rearStance"] = {
      at: [0, thickness, input.rearFoot],
      surface: { type: "rectangle", width: deckWidth, depth: footLength },
    };
  }

  return declareStandingBodies({
    base: "board",
    bodies: {
      board: { solids, sites },
    },
    rig: {
      symmetries: sidesAlike([
        ["leftRail", "rightRail"],
        ...(hasPalms ? ([["leftPush", "rightPush"]] as const) : []),
      ]),
    },
    totalKg,
  });
}
