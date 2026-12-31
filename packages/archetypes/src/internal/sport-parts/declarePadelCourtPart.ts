import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { MEASURE } from "../authored-measures/MEASURE";
import { squareNet } from "../contact-surfaces/squareNet";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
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
    netMesh = PADEL_COURT_REFERENCE.netMesh,
    mesh = PADEL_COURT_REFERENCE.mesh,
    netDensity = PADEL_COURT_REFERENCE.netDensity,
    fenceDensity = PADEL_COURT_REFERENCE.fenceDensity,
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

  const end: Measure = MEASURE.times(0.5, length);
  const side: Measure = MEASURE.times(0.5, width);
  const gap: Measure = MEASURE.times(0.5, openingWidth);
  const walled: Measure = MEASURE.less(end, MEASURE.times(2, panel));
  const open: Measure = MEASURE.less(walled, gap);
  const halfSheet: Measure = MEASURE.times(0.5, sheet);
  const fenceThick: Measure = MEASURE.times(2, wire);
  const behind: Measure = MEASURE.most(sheet, fenceThick);
  const postOuterX: Measure = MEASURE.plus(side, behind, MEASURE.times(0.5, frame));
  const reach: Measure = MEASURE.less(side, post);
  const hem: Measure = MEASURE.less(net, netBand);
  const endHem: Measure = MEASURE.less(netEnd, netBand);

  const solids: Record<string, IStandingBodies.Solid> = {
    net: {
      material: "fabric",
      color: colors.net,
      opacity: 0,
      weight: { type: "allocated", density: netDensity },
      shape: {
        type: "extrusion",
        outer: [
          { x: reach, y: 0 },
          { x: MEASURE.times(-1, reach), y: 0 },
          { x: MEASURE.times(-1, reach), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
        ],
        depth: twine,
      },
    },
    netBand: {
      material: "fabric",
      color: colors.band,
      weight: { type: "allocated", density: netDensity },
      shape: {
        type: "extrusion",
        outer: [
          { x: MEASURE.times(-1, reach), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
          { x: reach, y: netEnd },
          { x: 0, y: net },
          { x: MEASURE.times(-1, reach), y: netEnd },
        ],
        depth: netBandThickness,
      },
    },
    leftNetPost: {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [MEASURE.less(side, MEASURE.times(0.5, post)), MEASURE.times(0.5, postHeight), 0],
      drawing: postDress,
    },
    rightNetPost: {
      material: "steel",
      color: colors.steel,
      weight: { type: "allocated" },
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [MEASURE.times(-1, MEASURE.less(side, MEASURE.times(0.5, post))), MEASURE.times(0.5, postHeight), 0],
      drawing: postDress,
    },
  };

  const toe: Measure = MEASURE.times(0.5, twine);
  for (const [name, to] of [["netMeshLeft", reach], ["netMeshRight", MEASURE.times(-1, reach)]] as const) {
    solids[name] = {
      material: "fabric",
      color: colors.net,
      weight: { type: "drawing" },
      shape: squareNet<string>({
        corners: [
          { x: 0, y: toe },
          { x: to, y: toe },
          { x: to, y: endHem },
          { x: 0, y: hem },
        ],
        pitch: netMesh,
        twine,
      }),
    };
  }

  const meshFence = (
    name: string,
    run: Measure,
    rise: Measure,
    at: IStandingBodies.Point,
    sidePanel: boolean,
  ): void => {
    const halfRun: Measure = MEASURE.times(0.5, MEASURE.less(run, wire));
    const halfRise: Measure = MEASURE.times(0.5, MEASURE.less(rise, wire));
    const place = { at, ...(sidePanel && { turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z }) };
    solids[name] = {
      ...place,
      material: "steel",
      color: colors.steel,
      opacity: 0,
      weight: { type: "allocated", density: fenceDensity },
      shape: { type: "box", width: run, height: rise, depth: fenceThick },
    };
    solids[`${name}Mesh`] = {
      ...place,
      material: "steel",
      color: colors.steel,
      weight: { type: "drawing" },
      shape: squareNet<string>({
        corners: [
          { x: MEASURE.times(-1, halfRun), y: MEASURE.times(-1, halfRise) },
          { x: halfRun, y: MEASURE.times(-1, halfRise) },
          { x: halfRun, y: halfRise },
          { x: MEASURE.times(-1, halfRun), y: halfRise },
        ],
        pitch: mesh,
        twine: wire,
        lap: wire,
      }),
    };
  };

  for (const [name, toward] of [["near", -1], ["far", 1]] as const) {
    const wallZ: Measure = MEASURE.times(toward, MEASURE.plus(end, halfSheet));
    solids[`${name}BackWall`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wall, depth: sheet },
      at: [0, MEASURE.times(0.5, wall), wallZ],
    };
    const rise: Measure = MEASURE.less(endFence, wall);
    meshFence(`${name}BackFence`, width, rise, [0, MEASURE.plus(wall, MEASURE.times(0.5, rise)), MEASURE.times(toward, MEASURE.plus(end, wire))], false);
  }

  for (const [name, across, toward] of [
    ["nearLeft", 1, -1],
    ["nearRight", -1, -1],
    ["farLeft", 1, 1],
    ["farRight", -1, 1],
  ] as const) {
    const wallX: Measure = MEASURE.times(across, MEASURE.plus(side, halfSheet));
    const fenceX: Measure = MEASURE.times(across, MEASURE.plus(side, wire));
    const px: Measure = MEASURE.times(across, postOuterX);
    const highZ: Measure = MEASURE.times(toward, MEASURE.less(end, MEASURE.times(0.5, panel)));
    const lowZ: Measure = MEASURE.times(toward, MEASURE.less(end, MEASURE.times(1.5, panel)));
    const openZ: Measure = MEASURE.times(toward, MEASURE.plus(gap, MEASURE.times(0.5, open)));

    solids[`${name}High`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width: sheet, height: wall, depth: panel },
      at: [wallX, MEASURE.times(0.5, wall), highZ],
    };
    solids[`${name}Low`] = {
      material: "glass",
      color: colors.glass,
      weight: { type: "allocated" },
      shape: { type: "box", width: sheet, height: step, depth: panel },
      at: [wallX, MEASURE.times(0.5, step), lowZ],
    };

    const highFenceH: Measure = MEASURE.less(endFence, wall);
    const lowFenceH: Measure = MEASURE.less(fence, step);
    meshFence(`${name}HighFence`, panel, highFenceH, [fenceX, MEASURE.plus(wall, MEASURE.times(0.5, highFenceH)), highZ], true);
    meshFence(`${name}LowFence`, panel, lowFenceH, [fenceX, MEASURE.plus(step, MEASURE.times(0.5, lowFenceH)), lowZ], true);
    meshFence(`${name}Fence`, open, fence, [fenceX, MEASURE.times(0.5, fence), openZ], true);

    for (const [kind, z, tall] of [
      ["CornerPost", MEASURE.times(toward, end), endFence],
      ["HighPost", MEASURE.times(toward, MEASURE.less(end, panel)), endFence],
      ["LowPost", MEASURE.times(toward, walled), fence],
      ["OpeningPost", MEASURE.times(toward, gap), fence],
    ] as const) {
      solids[`${name}${kind}`] = {
        material: "steel",
        color: colors.steel,
        weight: { type: "allocated" },
        shape: { type: "box", width: frame, height: tall, depth: frame },
        at: [px, MEASURE.times(0.5, tall), z],
        drawing: postDress,
      };
    }
  }

  const lintelH: Measure = MEASURE.less(fence, openingHeight);
  for (const [name, across] of [["leftLintelFence", 1], ["rightLintelFence", -1]] as const) {
    meshFence(name, openingWidth, lintelH, [MEASURE.times(across, MEASURE.plus(side, wire)), MEASURE.plus(openingHeight, MEASURE.times(0.5, lintelH)), 0], true);
  }

  return declareStandingBodies({
    base: "court",
    bodies: {
      court: {
        solids,
        sites: {
          net: { at: [0, net, 0], surface: { type: "point" } },
          end: { at: [0, 0, MEASURE.times(-1, end)], surface: { type: "point" } },
          far: { at: [0, 0, end], surface: { type: "point" } },
        },
      },
    },
    totalKg: massKg,
  });
}
