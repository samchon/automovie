import { CHESS_PIECE_REFERENCE } from "./CHESS_PIECE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeChessPiece } from "../../../../templates/props/AutoMovieArchetypeChessPiece";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { roundSection } from "../container-geometry/roundSection";
import { turnedForm } from "../detail-forms/turnedForm";
import { CHESS_PIECE_BUILD } from "../handheld-accessories/CHESS_PIECE_BUILD";
import { CHESS_PIECE_COLORS } from "../handheld-accessories/CHESS_PIECE_COLORS";
import { CHESS_PIECE_DRESS } from "../handheld-accessories/CHESS_PIECE_DRESS";
import { CHESS_PIECE_HEADS } from "../handheld-accessories/CHESS_PIECE_HEADS";
import { CHESS_PIECE_HEIGHTS } from "../handheld-accessories/CHESS_PIECE_HEIGHTS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Shares of height and base where the author states no override. */
const SHARES = { base: 0.45, foot: 0.15, stem: 0.45, collar: 0.62 } as const;

/** Hollow of the stem and rolled rim of the collar, matching `drawChessPiece`. */
const HOLLOW = [
  [0, 1],
  [0.12, 0.6],
  [0.3, 0.32],
  [0.55, 0.12],
  [1, 0],
] as const;

const COLLAR = [
  [0, 0.92],
  [0.25, 1],
  [0.75, 1],
  [1, 0.9],
] as const;

const TOWER_DRAWING = turnedForm([
  [0.8, 0],
  [0.8, 0.5],
  [0.86, 0.62],
  [0.97, 0.7],
  [1, 0.76],
  [1, 1],
]);

/** A wooden chess piece standing on its base at the origin along `+Y`. */
export function declareChessPiecePart(
  params: AutoMovieArchetypeChessPiece.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeChessPiece.REFERENCE = CHESS_PIECE_REFERENCE;
  const kind: AutoMovieArchetypeChessPiece.Kind = params.kind ?? "pawn";
  const side: AutoMovieArchetypeChessPiece.Side = params.side ?? "white";
  const crown: Readonly<AutoMovieArchetypeChessPiece.Head> = params.head ?? CHESS_PIECE_HEADS[kind];
  const build = { ...CHESS_PIECE_BUILD, ...params.build };
  const color: string = { ...CHESS_PIECE_COLORS, ...params.colors }[side];
  const wood = { matter: "wood", color } as const;

  const height: Measure = params.height ?? CHESS_PIECE_HEIGHTS[kind];
  const base: Measure = params.base ?? times(SHARES.base, height);
  const foot: Measure = params.foot ?? times(SHARES.foot, height);
  const stem: Measure = params.stem ?? times(SHARES.stem, base);
  const collar: Measure = params.collar ?? times(SHARES.collar, base);
  const headWidth: Measure = params.headWidth ?? times(crown.across.head, base);
  const headRadius: Measure = times(0.5, headWidth);

  const headHeight: Measure =
    crown.type === "ball"
      ? headWidth
      : params.headHeight ?? times(crown.rise.headHeight, height);
  const finialHeight: Measure =
    crown.type === "turned"
      ? params.finial ?? times(crown.rise.finial, height)
      : 0;
  const bodyHeight: Measure =
    crown.type === "turned"
      ? less(less(less(height, foot), headHeight), finialHeight)
      : less(less(height, foot), headHeight);

  const flareR: Measure = times(scaled<never>(0.5, build.flare), base);
  const stemR: Measure = times(0.5, stem);
  const collarR: Measure = times(0.5, collar);
  const waistY: Measure = times(build.waist, bodyHeight);
  const neckY: Measure = times(build.neck, bodyHeight);
  const ringY: Measure = times(build.ring, bodyHeight);

  const groups: IObjectPart.IGroup[] = [];
  const pieces: Record<string, IObjectPart.IPiece> = {
    base: rodPiece(times(0.5, base), foot, { ...wood, at: [0, times(0.5, foot), 0] }),
    body: {
      ...turnedPiece(
        [
          { y: 0, radius: flareR },
          { y: waistY, radius: stemR },
          { y: neckY, radius: stemR },
          { y: ringY, radius: collarR },
          { y: bodyHeight, radius: collarR },
        ],
        { ...wood, at: [0, foot, 0] },
      ),
      drawing: AutoMovieArchetypeSketch.revolve<string>([
        ...HOLLOW.map(([up, share]) => ({
          x: plus(times(share, flareR), times(difference<never>(1, share), stemR)),
          y: times(up, waistY),
        })),
        { x: stemR, y: neckY },
        ...COLLAR.map(([up, share]) => ({
          x: times(share, collarR),
          y: plus(times(difference<never>(1, up), ringY), times(up, bodyHeight)),
        })),
      ]),
    },
  };

  const headBaseY: Measure = plus(foot, bodyHeight);
  if (crown.type === "turned") {
    const stations = crown.profile.map(([out, up]) => ({
      y: times(up, headHeight),
      radius: times(out, headRadius),
    }));
    pieces["head"] = {
      ...turnedPiece([stations[0]!, stations[1]!, ...stations.slice(2)], {
        ...wood,
        at: [0, headBaseY, 0],
      }),
      drawing: AutoMovieArchetypeSketch.loft<string>(
        stations.map(({ y, radius }) => roundSection<string>(y, radius)),
      ),
    };
    const headTopY: Measure = plus(headBaseY, headHeight);
    if (crown.points !== undefined) {
      const pointR: Measure = times(crown.points.radius, headRadius);
      const orbit: Measure = times(crown.points.out, headRadius);
      const degrees = MEASURE.over(times(360, { dimension: "{point}" }), crown.points.count);
      const point = ballPiece(pointR, {
        ...wood,
        at: [0, headTopY, 0],
        mount: [times(-1, orbit), 0, 0],
        turn: tilted("y", times(-1, degrees)),
      });
      groups.push({
        count: { name: "points", value: crown.points.count, least: 0, reason: "A crown can lack points." },
        index: "point",
        each: { pieces: { "point-{point}": point } },
      });
    }
    if (crown.finial.type === "ball") {
      pieces["ball"] = ballPiece(times(0.5, finialHeight), {
        ...wood,
        at: [0, plus(headTopY, times(0.5, finialHeight)), 0],
      });
    } else {
      const thick: Measure = times(crown.finial.thickness, finialHeight);
      pieces["cross"] = {
        shape: {
          type: "extrusion",
          depth: thick,
          outer: crown.finial.outline.map(([across, up]) => ({
            x: times(across, finialHeight),
            y: times(up, finialHeight),
          })),
        },
        ...wood,
        at: [0, headTopY, 0],
      };
    }
  } else if (crown.type === "carved") {
    const thick: Measure = params.headThickness ?? times(crown.across.headThickness, base);
    pieces["head"] = {
      shape: {
        type: "extrusion",
        depth: thick,
        outer: crown.outline.map(([ahead, up]) => ({
          x: times(ahead, headWidth),
          y: times(up, headHeight),
        })),
      },
      ...wood,
      at: [0, headBaseY, 0],
      turn: tilted("y", side === "white" ? -90 : 90),
    };
  } else if (crown.type === "tower") {
    const merlonH: Measure = params.merlon ?? times(crown.rise.merlon, height);
    const wallT: Measure = params.wall ?? times(crown.across.wall, base);
    const towerH: Measure = less(headHeight, merlonH);
    pieces["head"] = {
      ...rodPiece(headRadius, towerH, {
        ...wood,
        at: [0, plus(headBaseY, times(0.5, towerH)), 0],
      }),
      drawing: TOWER_DRAWING,
    };
    const merlonBaseY: Measure = plus(headBaseY, towerH);
    const innerR: Measure = less(headRadius, wallT);
    const from = MEASURE.over(times({ dimension: "{merlon}" }, 360), crown.merlons.count);
    const merlon: IObjectPart.IPiece = {
      shape: {
        type: "tube",
        segments: 3,
        arc: { from, to: plus(from, crown.merlons.arc) },
        stations: [
          { y: 0, outer: headRadius, inner: innerR },
          { y: merlonH, outer: headRadius, inner: innerR },
        ],
      },
      ...wood,
      at: [0, merlonBaseY, 0],
    };
    groups.push({
      count: { name: "merlons", value: crown.merlons.count, least: 0, reason: "The parapet can stand bare." },
      index: "merlon",
      each: { pieces: { "merlon-{merlon}": merlon } },
    });
  } else {
    pieces["head"] = ballPiece(headRadius, {
      ...wood,
      at: [0, plus(headBaseY, headRadius), 0],
    });
  }

  const unchanged: boolean =
    params.height === undefined &&
    params.base === undefined &&
    params.foot === undefined &&
    params.stem === undefined &&
    params.collar === undefined &&
    params.headWidth === undefined &&
    (crown.type === "ball" || params.headHeight === undefined) &&
    (crown.type !== "carved" || params.headThickness === undefined) &&
    (crown.type !== "turned" || params.finial === undefined) &&
    (crown.type !== "tower" || (params.merlon === undefined && params.wall === undefined)) &&
    params.build?.flare === undefined &&
    params.build?.waist === undefined &&
    params.build?.neck === undefined &&
    params.build?.ring === undefined &&
    params.head === undefined;

  return declareObjectPart({
    groups,
    kg: params.kg ?? (unchanged ? reference[kind].mass : undefined),
    pieces: dressPieces(pieces, CHESS_PIECE_DRESS),
    sites: {
      grip: bodyGrip(
        [0, plus(foot, times(build.grip, bodyHeight)), 0],
        "y+z",
        times(build.hold, bodyHeight),
        stemR,
        { matter: "wood" },
      ),
      rest: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(0.5, base) },
        matter: "wood",
      },
    },
  });
}
