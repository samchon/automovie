import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { squareNet } from "../contact-surfaces/squareNet";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { VOLLEYBALL_NET_BANDS } from "../field-and-court/VOLLEYBALL_NET_BANDS";
import { VOLLEYBALL_NET_BUILD } from "../field-and-court/VOLLEYBALL_NET_BUILD";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

const CLASS_HEIGHT: Readonly<Record<AutoMovieArchetypeVolleyballNet.Net, number>> = {
  men: 2.43,
  women: 2.24,
};

/**
 * A regulation volleyball net along `X` at its class height, with top band, side antennae
 * over the sidelines and round posts outside them.
 */
export function declareVolleyballNetPart(
  input: AutoMovieArchetypeVolleyballNet.IPartParams = {},
): IAutoMoviePartAssembly {
  const bandOf = (key: keyof typeof VOLLEYBALL_NET_BANDS): IStandingBodies.Measure => {
    const b = VOLLEYBALL_NET_BANDS[key]!;
    return "value" in b ? b.value : bandMiddle(b);
  };
  const netClass: AutoMovieArchetypeVolleyballNet.Net = input.net ?? "men";
  const width: Measure = input.width ?? bandOf("width");
  const board: Measure = input.board ?? bandOf("board");
  const height: Measure = input.height ?? CLASS_HEIGHT[netClass];
  const offset: Measure = input.offset ?? bandOf("offset");
  const post: Measure = input.post ?? bandOf("post");
  const postDiameter: Measure = input.postDiameter ?? 0.1;
  const meshDepth: Measure = input.meshDepth ?? 0.005;
  const antennaRadius: Measure = input.antennaRadius ?? 0.005;
  const massKg: Measure = input.massKg ?? 40;
  const build = { ...VOLLEYBALL_NET_BUILD, ...input.build };
  const colors = { ...COURT_COLORS.volleyballNet, ...input.colors };
  const dress = (piece: string) => dressOf(COURT_DRESSES.volleyballNet, piece);

  const postR: Measure = MEASURE.times(0.5, postDiameter);
  const postX: Measure = MEASURE.plus(build.side, offset);
  const footY: Measure = MEASURE.less(height, board);
  const antennaLen: Measure = MEASURE.plus(board, build.antenna);

  const solids: Record<string, IStandingBodies.Solid> = {
    postLeft: {
      material: "steel",
      color: colors.post,
      weight: { type: "allocated" },
      shape: roundRod(post, postR),
      at: [postX, 0, 0],
      drawing: dress("post-left"),
    },
    postRight: {
      material: "steel",
      color: colors.post,
      weight: { type: "allocated" },
      shape: roundRod(post, postR),
      at: [MEASURE.times(-1, postX), 0, 0],
      drawing: dress("post-right"),
    },
    net: {
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      opacity: 0,
      shape: { type: "box", width, height: board, depth: meshDepth },
      at: [0, MEASURE.less(height, MEASURE.times(0.5, board)), 0],
    },
    twine: {
      material: "fabric",
      color: colors.net,
      weight: { type: "drawing" },
      shape: squareNet<string>({
        corners: [
          { x: MEASURE.times(-0.5, width), y: footY },
          { x: MEASURE.times(0.5, width), y: footY },
          { x: MEASURE.times(0.5, width), y: MEASURE.less(height, build.band) },
          { x: MEASURE.times(-0.5, width), y: MEASURE.less(height, build.band) },
        ],
        pitch: build.pitch,
        twine: build.twine,
      }),
    },
    netBand: {
      material: "fabric",
      color: colors.band,
      weight: { type: "allocated" },
      shape: {
        type: "box",
        width,
        height: build.band,
        depth: MEASURE.plus(meshDepth, MEASURE.times(2, build.twine)),
      },
      at: [0, MEASURE.less(height, MEASURE.times(0.5, build.band)), 0],
    },
    antennaLeft: {
      material: "composite",
      color: colors.antenna,
      weight: { type: "allocated" },
      shape: roundRod(antennaLen, antennaRadius),
      at: [build.side, footY, 0],
    },
    antennaRight: {
      material: "composite",
      color: colors.antenna,
      weight: { type: "allocated" },
      shape: roundRod(antennaLen, antennaRadius),
      at: [MEASURE.times(-1, build.side), footY, 0],
    },
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, height, 0],
      surface: { type: "span", length: width, radius: MEASURE.times(0.5, meshDepth) },
    },
    leftPost: {
      at: [postX, MEASURE.times(0.5, post), 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: post, radius: postR },
      holds: { turnX: { type: "open" } },
    },
    rightPost: {
      at: [MEASURE.times(-1, postX), MEASURE.times(0.5, post), 0],
      turn: SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
      surface: { type: "span", length: post, radius: postR },
      holds: { turnX: { type: "open" } },
    },
  };

  if (input.hemEdges === true) {
    sites["hemTop"] = {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: MEASURE.times(2, build.band) },
    };
    sites["hemFootLeft"] = {
      at: [MEASURE.times(0.5, width), MEASURE.plus(footY, MEASURE.times(0.5, build.pitch)), 0],
      surface: { type: "rectangle", width: build.pitch, depth: build.pitch },
    };
    sites["hemFootRight"] = {
      at: [MEASURE.times(-0.5, width), MEASURE.plus(footY, MEASURE.times(0.5, build.pitch)), 0],
      surface: { type: "rectangle", width: build.pitch, depth: build.pitch },
    };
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
