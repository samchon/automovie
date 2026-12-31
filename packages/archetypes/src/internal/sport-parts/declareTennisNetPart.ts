import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { squareNet } from "../contact-surfaces/squareNet";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { TENNIS_NET_BANDS } from "../field-and-court/TENNIS_NET_BANDS";
import { TENNIS_NET_BUILD } from "../field-and-court/TENNIS_NET_BUILD";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A regulation tennis net spanning the XY plane between two square posts with a sagging
 * top cord, white tape band and centre strap.
 */
export function declareTennisNetPart(
  input: AutoMovieArchetypeTennisNet.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? TENNIS_NET_BANDS.width!.value;
  const height: Measure = input.height ?? TENNIS_NET_BANDS.height!.value;
  const post: Measure = input.post ?? TENNIS_NET_BANDS.post!.value;
  const offset: Measure = input.offset ?? TENNIS_NET_BANDS.offset!.value;
  const bar: Measure = input.bar ?? TENNIS_NET_BANDS.bar!.value;
  const massKg: Measure = input.massKg ?? 30;
  const build = { ...TENNIS_NET_BUILD, ...input.build };
  const colors = { ...COURT_COLORS.tennisNet, ...input.colors };
  const dress = (piece: string) => dressOf(COURT_DRESSES.tennisNet, piece);

  const postX: Measure = MEASURE.plus(MEASURE.times(0.5, width), offset);
  const tall: Measure = MEASURE.plus(post, build.above);
  const binding: Measure = MEASURE.plus(build.cord, build.twine);
  const postHem: Measure = MEASURE.less(post, build.tape);
  const centreHem: Measure = MEASURE.less(height, build.tape);

  const solids: Record<string, IStandingBodies.Solid> = {
    strap: {
      material: "fabric",
      color: colors.tape,
      weight: { type: "allocated" },
      shape: { type: "box", width: build.strap, height, depth: binding },
      at: [0, MEASURE.times(0.5, height), 0],
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const px: Measure = MEASURE.times(side, postX);
    const minX: Measure = side === 1 ? 0 : px;
    const maxX: Measure = side === 1 ? px : 0;
    const minY: Measure = side === 1 ? height : post;
    const maxY: Measure = side === 1 ? post : height;
    const minHem: Measure = side === 1 ? centreHem : postHem;
    const maxHem: Measure = side === 1 ? postHem : centreHem;

    solids[`post-${name}`] = {
      material: "steel",
      color: colors.post,
      weight: { type: "allocated" },
      shape: { type: "box", width: bar, height: tall, depth: bar },
      at: [px, MEASURE.times(0.5, tall), 0],
      drawing: dress(`post-${name}`),
    };
    solids[`cord-${name}`] = {
      material: "steel",
      color: colors.tape,
      weight: { type: "allocated" },
      ...strutBetween([px, post, 0], [0, height, 0], MEASURE.times(0.5, build.cord)),
      drawing: dress(`cord-${name}`),
    };
    const corners = [
      { x: minX, y: 0 },
      { x: maxX, y: 0 },
      { x: maxX, y: maxHem },
      { x: minX, y: minHem },
    ];
    solids[`net-${name}`] = {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      opacity: 0,
      shape: { type: "extrusion", outer: corners, depth: build.panel },
    };
    solids[`twine-${name}`] = {
      material: "fabric",
      color: colors.net,
      weight: { type: "drawing" },
      shape: squareNet<string>({ corners, pitch: build.pitch, twine: build.twine }),
    };
    solids[`tape-${name}`] = {
      material: "fabric",
      color: colors.tape,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: minX, y: minHem },
          { x: maxX, y: maxHem },
          { x: maxX, y: maxY },
          { x: minX, y: minY },
        ],
        depth: binding,
      },
    };
  }

  const sites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, height, 0],
      surface: { type: "span", length: build.strap, radius: MEASURE.times(0.5, build.cord) },
    },
    leftPost: {
      at: [postX, MEASURE.times(0.5, tall), 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: tall, radius: MEASURE.times(0.5, bar) },
    },
    rightPost: {
      at: [MEASURE.times(-1, postX), MEASURE.times(0.5, tall), 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: tall, radius: MEASURE.times(0.5, bar) },
    },
  };

  if (input.hemEdges === true) {
    sites["hemStrap"] = {
      at: [0, MEASURE.times(0.5, height), 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "rectangle", width: height, depth: build.strap },
    };
    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px: Measure = MEASURE.times(side, postX);
      sites[`hemCord${label}`] = {
        at: [MEASURE.times(0.5, px), MEASURE.times(0.5, MEASURE.plus(post, height)), 0],
        surface: { type: "rectangle", width: postX, depth: MEASURE.times(2, build.tape) },
      };
      sites[`hemPost${label}`] = {
        at: [px, MEASURE.times(0.5, post), 0],
        turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
        surface: { type: "rectangle", width: post, depth: build.strap },
      };
    }
  }

  return declareStandingBodies({
    base: "net",
    bodies: {
      net: { solids, sites },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftPost", "rightPost"]])],
    },
  });
}
