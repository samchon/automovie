import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { POOL_EDGE_BANDS } from "../field-and-court/POOL_EDGE_BANDS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A swimming pool end-wall segment with its deck lip at the origin, `+Z` into the pool,
 * submerged rest ledge, and optional sloped starting platform with backstroke grip.
 */
export function declarePoolEdgePart(
  input: AutoMovieArchetypePoolEdge.IPartParams = {},
): IAutoMoviePartAssembly {
  const wallBand = (key: keyof typeof POOL_EDGE_BANDS.wall): number => {
    const b = POOL_EDGE_BANDS.wall[key]!;
    return "value" in b ? b.value : bandMiddle(b);
  };
  const platBand = (key: keyof typeof POOL_EDGE_BANDS.platform): number => {
    const b = POOL_EDGE_BANDS.platform[key]!;
    return "value" in b ? b.value : bandMiddle(b);
  };

  const width: Measure = input.width ?? wallBand("width");
  const freeboard: Measure = input.freeboard ?? wallBand("freeboard");
  const poolDepth: Measure = input.poolDepth ?? wallBand("poolDepth");
  const ledgeDepth: Measure = input.ledgeDepth ?? wallBand("ledgeDepth");
  const ledgeWidth: Measure = input.ledgeWidth ?? wallBand("ledgeWidth");
  const deck: Measure = input.deck ?? 1;
  const ledge: Measure = input.ledge ?? 0.1;
  const massKg: Measure = input.massKg ?? 3050;
  const colors = { ...COURT_COLORS.poolEdge, ...input.colors };

  const wallH: Measure = M.plus(freeboard, poolDepth);
  const waterY: Measure = M.times(-1, freeboard);
  const restY: Measure = M.less(waterY, ledgeDepth);

  const solids: Record<string, IStandingBodies.Solid> = {
    wall: {
      material: "concrete",
      color: colors.wall,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: wallH, depth: deck },
      at: [0, M.times(-0.5, wallH), M.times(-0.5, deck)],
      drawing: APPARATUS_DRESSES.sheetY,
    },
    restLedge: {
      material: "concrete",
      color: colors.wall,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: ledge, depth: ledgeWidth },
      at: [0, M.less(restY, M.times(0.5, ledge)), M.times(0.5, ledgeWidth)],
    },
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, 0, 0],
      width,
      surface: { type: "point" },
    },
    deckFace: {
      at: [0, 0, M.times(-0.5, deck)],
      surface: { type: "rectangle", width, depth: deck },
    },
    wall: {
      at: [0, M.times(-0.5, wallH), 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: wallH },
    },
    edge: {
      at: [0, 0, 0],
      surface: { type: "span", length: width, radius: 0.01 },
    },
    water: {
      at: [0, waterY, 0],
      width,
      surface: { type: "point" },
    },
    restEdge: {
      at: [0, restY, ledgeWidth],
      surface: { type: "span", length: width, radius: 0.01 },
    },
  };

  if (input.platform === true) {
    const platformHeight: Measure = input.platformHeight ?? platBand("platformHeight");
    const platformSize: Measure = input.platformSize ?? platBand("platformSize");
    const slab: Measure = input.slab ?? 0.04;
    const slope: Measure = input.slope ?? platBand("slope");
    const gripHeight: Measure = input.gripHeight ?? 0.45;
    const grip: Measure = input.grip ?? 0.03;
    const handRoom: Measure = input.handRoom ?? 0.08;

    const rise: Measure = M.less(platformHeight, freeboard);
    const halfSize: Measure = M.times(0.5, platformSize);
    const halfSlab: Measure = M.times(0.5, slab);
    const sinSlope: Measure = M.sine(slope);
    const cosSlope: Measure = M.cosine(slope);
    const topCenterY: Measure = M.less(rise, M.times(halfSlab, cosSlope));
    const topCenterZ: Measure = M.less(M.times(-1, halfSize), M.times(halfSlab, sinSlope));
    const faceY: Measure = M.less(rise, M.times(halfSize, sinSlope));
    const faceZ: Measure = M.plus(M.times(-1, halfSize), M.times(halfSize, cosSlope));

    const setback: Measure = M.plus(grip, handRoom);
    const sole: Measure = M.less(platformSize, setback);
    const behindZ: Measure = M.times(-0.5, M.plus(platformSize, setback));
    const pedHeight: Measure = M.less(rise, M.times(0.5, slab));
    const handY: Measure = M.less(gripHeight, freeboard);
    const gripR: Measure = M.times(0.5, grip);
    const barZ: Measure = M.times(-0.5, grip);

    solids["pedestal"] = {
      material: "composite",
      color: colors.pedestal,
      weight: { type: "allocated" },
      shape: { type: "box", width: platformSize, height: pedHeight, depth: sole },
      at: [0, M.times(0.5, pedHeight), behindZ],
    };
    solids["top"] = {
      material: "composite",
      color: colors.platform,
      weight: { type: "allocated" },
      shape: { type: "box", width: platformSize, height: slab, depth: platformSize },
      at: [0, topCenterY, topCenterZ],
      turn: turnedFrame("x", slope),
      drawing: dressOf(COURT_DRESSES.poolEdge, "top"),
    };
    solids["backstrokeGrip"] = {
      material: "steel",
      color: colors.grip,
      weight: { type: "allocated" },
      ...strutBetween([M.times(-1, halfSize), handY, barZ], [halfSize, handY, barZ], gripR),
    };

    sites["platform"] = {
      at: [0, rise, M.times(-1, halfSize)],
      turn: turnedFrame("x", slope),
      surface: { type: "rectangle", width: platformSize, depth: platformSize },
    };
    sites["face"] = {
      at: [0, faceY, faceZ],
      turn: turnedFrame("x", slope),
      surface: { type: "span", length: platformSize, radius: halfSlab },
    };
    sites["backstrokeGrip"] = {
      at: [0, handY, barZ],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "span", length: platformSize, radius: gripR },
      holds: { turnX: { type: "open" } },
    };
  }

  return declareStandingBodies({
    base: "edge",
    bodies: {
      edge: { solids, sites },
    },
    totalKg: massKg,
  });
}
