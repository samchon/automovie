import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { PADEL_COURT_REFERENCE } from "../sport-implements/PADEL_COURT_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A padel court enclosure standing on the floor centred under the net's middle: glass back
 * and stepped side walls, framed steel mesh fences with side entry openings, and the central
 * net with posts and tape band.
 */
export function declarePadelCourtPart(
  input: AutoMovieArchetypePadelCourt.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = PADEL_COURT_REFERENCE.length,
    width = PADEL_COURT_REFERENCE.width,
    net = PADEL_COURT_REFERENCE.net,
    netEnd = PADEL_COURT_REFERENCE.netEnd,
    netBand = PADEL_COURT_REFERENCE.netBand,
    netBandThickness = PADEL_COURT_REFERENCE.netBandThickness,
    twine = PADEL_COURT_REFERENCE.twine,
    post = PADEL_COURT_REFERENCE.post,
    postHeight = PADEL_COURT_REFERENCE.postHeight,
    wall = PADEL_COURT_REFERENCE.wall,
    step = PADEL_COURT_REFERENCE.step,
    panel = PADEL_COURT_REFERENCE.panel,
    sheet = PADEL_COURT_REFERENCE.sheet,
    fence = PADEL_COURT_REFERENCE.fence,
    endFence = PADEL_COURT_REFERENCE.endFence,
    openingWidth = PADEL_COURT_REFERENCE.openingWidth,
    openingHeight = PADEL_COURT_REFERENCE.openingHeight,
    wire = PADEL_COURT_REFERENCE.wire,
    frame = PADEL_COURT_REFERENCE.frame,
    massKg = 8000,
  } = input;
  const colors = { ...SPORT_COLORS.padelCourt, ...input.colors };
  const postDress = dressOf(SPORT_DRESSES.padelCourt, "nearLeftCornerPost");

  const end: Measure = M.times(0.5, length);
  const side: Measure = M.times(0.5, width);
  const gap: Measure = M.times(0.5, openingWidth);
  const walled: Measure = M.less(end, M.times(2, panel));
  const open: Measure = M.less(walled, gap);
  const halfSheet: Measure = M.times(0.5, sheet);
  const fenceThick: Measure = M.times(2, wire);
  const behind: Measure = M.most(sheet, fenceThick);
  const postOuterX: Measure = M.plus(side, behind, M.times(0.5, frame));
  const reach: Measure = M.less(side, post);
  const hem: Measure = M.less(net, netBand);
  const endHem: Measure = M.less(netEnd, netBand);

  const solids: Record<string, IStandingBodies.Solid> = {
    net: {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: reach, y: 0 },
          { x: M.times(-1, reach), y: 0 },
          { x: M.times(-1, reach), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
        ],
        depth: twine,
      },
    },
    netBand: {
      material: "fabric",
      color: colors.band,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: M.times(-1, reach), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
          { x: reach, y: netEnd },
          { x: 0, y: net },
          { x: M.times(-1, reach), y: netEnd },
        ],
        depth: netBandThickness,
      },
    },
    leftNetPost: {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [M.less(side, M.times(0.5, post)), M.times(0.5, postHeight), 0],
      drawing: postDress,
    },
    rightNetPost: {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [M.times(-1, M.less(side, M.times(0.5, post))), M.times(0.5, postHeight), 0],
      drawing: postDress,
    },
  };

  for (const [name, toward] of [["near", -1], ["far", 1]] as const) {
    const wallZ: Measure = M.times(toward, M.plus(end, halfSheet));
    solids[`${name}BackWall`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: sheet },
      at: [0, M.times(0.5, wall), wallZ],
    };
    const rise: Measure = M.less(endFence, wall);
    solids[`${name}BackFence`] = {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: rise, depth: fenceThick },
      at: [0, M.plus(wall, M.times(0.5, rise)), M.times(toward, M.plus(end, wire))],
    };
  }

  for (const [name, across, toward] of [
    ["nearLeft", 1, -1],
    ["nearRight", -1, -1],
    ["farLeft", 1, 1],
    ["farRight", -1, 1],
  ] as const) {
    const wallX: Measure = M.times(across, M.plus(side, halfSheet));
    const fenceX: Measure = M.times(across, M.plus(side, wire));
    const px: Measure = M.times(across, postOuterX);
    const highZ: Measure = M.times(toward, M.less(end, M.times(0.5, panel)));
    const lowZ: Measure = M.times(toward, M.less(end, M.times(1.5, panel)));
    const openZ: Measure = M.times(toward, M.plus(gap, M.times(0.5, open)));

    solids[`${name}High`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width: sheet, height: wall, depth: panel },
      at: [wallX, M.times(0.5, wall), highZ],
    };
    solids[`${name}Low`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width: sheet, height: step, depth: panel },
      at: [wallX, M.times(0.5, step), lowZ],
    };

    const highFenceH: Measure = M.less(endFence, wall);
    const lowFenceH: Measure = M.less(fence, step);
    solids[`${name}HighFence`] = {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: fenceThick, height: highFenceH, depth: panel },
      at: [fenceX, M.plus(wall, M.times(0.5, highFenceH)), highZ],
    };
    solids[`${name}LowFence`] = {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: fenceThick, height: lowFenceH, depth: panel },
      at: [fenceX, M.plus(step, M.times(0.5, lowFenceH)), lowZ],
    };
    solids[`${name}Fence`] = {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: fenceThick, height: fence, depth: open },
      at: [fenceX, M.times(0.5, fence), openZ],
    };

    for (const [kind, z, tall] of [
      ["CornerPost", M.times(toward, end), endFence],
      ["HighPost", M.times(toward, M.less(end, panel)), endFence],
      ["LowPost", M.times(toward, walled), fence],
      ["OpeningPost", M.times(toward, gap), fence],
    ] as const) {
      solids[`${name}${kind}`] = {
        material: "steel",
        color: colors.steel,
        weight: { type: "allocated" },
        shape: { type: "box", width: frame, height: tall, depth: frame },
        at: [px, M.times(0.5, tall), z],
        drawing: postDress,
      };
    }
  }

  const lintelH: Measure = M.less(fence, openingHeight);
  for (const [name, across] of [["leftLintelFence", 1], ["rightLintelFence", -1]] as const) {
    solids[name] = {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: fenceThick, height: lintelH, depth: openingWidth },
      at: [M.times(across, M.plus(side, wire)), M.plus(openingHeight, M.times(0.5, lintelH)), 0],
    };
  }

  return declareStandingBodies({
    base: "court",
    bodies: {
      court: {
        solids,
        sites: {
          net: { at: [0, net, 0], surface: { type: "point" } },
          end: { at: [0, 0, M.times(-1, end)], surface: { type: "point" } },
          far: { at: [0, 0, end], surface: { type: "point" } },
        },
      },
    },
    totalKg: massKg,
  });
}
