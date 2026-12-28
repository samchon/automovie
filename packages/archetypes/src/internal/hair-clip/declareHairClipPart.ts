import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { geared } from "../rig-ties/geared";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { HAIR_CLIP_BUILDS } from "./HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "./HAIR_CLIP_COLORS";
import { HAIR_CLIP_DRESS } from "./HAIR_CLIP_DRESS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Declare a claw clip, bobby pin or headband standing on `y = 0`. */
export function declareHairClipPart(
  params: AutoMovieArchetypeHairClip.IPartParams,
  reference: typeof AutoMovieArchetypeHairClip.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeHairClip.Kind = params.kind ?? "clawClip";
  if (kind === "bobbyPin") {
    return declareBobbyPinPart(
      params.kind === "bobbyPin" ? params : { ...params, kind: "bobbyPin" },
      reference.bobbyPin,
    );
  }
  if (kind === "headband") {
    return declareHeadbandPart(
      params.kind === "headband" ? params : { ...params, kind: "headband" },
      reference.headband,
    );
  }
  return declareClawClipPart(
    params.kind === "clawClip" ? params : { ...params, kind: "clawClip" },
    reference.clawClip,
  );
}

function declareClawClipPart(
  params: Extract<AutoMovieArchetypeHairClip.IPartParams, { kind?: "clawClip" }>,
  reference: typeof AutoMovieArchetypeHairClip.REFERENCE.clawClip,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      width: reference.width,
      height: reference.height,
      depth: reference.depth,
      thickness: reference.thickness,
      jawAngle: reference.jawAngle,
      mass: reference.mass,
    },
    params,
    [params.build, params.ring, params.wingWidth, params.wingSpread],
  );
  const build = { ...HAIR_CLIP_BUILDS.clawClip, ...params.build };
  const colors = { ...HAIR_CLIP_COLORS, ...params.colors };
  const { width, height, depth, thickness, jawAngle } = size;

  const tube: Measure = times(0.5, thickness);
  const barrelR: Measure = times(0.5 * build.barrel, thickness);
  const ring: Measure = params.ring ?? times(0.6, height);
  const wingWidth: Measure = params.wingWidth ?? times(0.6, depth);
  const wingSpread: Measure = params.wingSpread ?? times(0.25, width);
  const rise: Measure = times(0.5, ring);
  const centre: Measure = plus(tube, rise);
  const hingeY: Measure = plus(centre, rise);
  const toothRx: Measure = less(times(0.5, width), tube);
  const wingH: Measure = less(height, hingeY);

  const pieces: Record<string, IObjectPart.IPiece> = {
    barrel: rodPiece(barrelR, depth, {
      matter: "steel",
      color: colors.barrel,
      at: [0, hingeY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  };

  const jaws = [
    { side: "Left", sign: 1 as const, on: "jawAngle", teeth: build.leftTeeth, from: 90, to: -90 },
    {
      side: "Right",
      sign: -1 as const,
      on: "jawAngleRight",
      teeth: build.rightTeeth,
      from: 90,
      to: 270,
    },
  ] as const;

  for (const { side, sign, on, teeth, from, to } of jaws) {
    teeth.forEach((share, i) => {
      pieces[`tooth${side}${i}`] = {
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            {
              center: { x: 0, y: centre },
              radii: { x: toothRx, y: rise },
              from,
              to,
              segments: 12,
            },
          ],
        },
        matter: "plastic",
        volume: product<string>(Math.PI, tube, tube, plus(toothRx, rise), 1.5),
        color: colors.jaws,
        at: [0, 0, times(share, depth)],
        on,
      };
    });
    const firstZ: Measure = times(teeth[0]!, depth);
    const lastZ: Measure = times(teeth[teeth.length - 1]!, depth);
    const beamLen: Measure = less(lastZ, firstZ);
    const beamX: Measure = times(sign * Math.SQRT1_2, toothRx);
    const beamY: Measure = plus(centre, times(Math.SQRT1_2, rise));
    pieces[`beam${side}`] = rodPiece(tube, beamLen, {
      matter: "plastic",
      color: colors.jaws,
      at: [beamX, beamY, times(0.5, plus(firstZ, lastZ))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on,
    });
    const wingX: Measure = times(0.5 * sign, plus(barrelR, wingSpread));
    const wingY: Measure = plus(hingeY, times(0.5, wingH));
    pieces[`wing${side}`] = boxPiece([thickness, wingH, wingWidth], {
      matter: "plastic",
      color: colors.jaws,
      at: [wingX, wingY, 0],
      on,
    });
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, HAIR_CLIP_DRESS),
    moves: {
      jawAngle: {
        type: "hinge",
        at: [0, hingeY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, jawAngle],
      },
      jawAngleRight: {
        type: "hinge",
        at: [0, hingeY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, jawAngle],
        drive: "follower",
      },
    },
    rig: {
      couplings: [geared("jawAngleRight", "jawAngle", 1)],
    },
    sites: {
      leftGrip: {
        on: "jawAngle",
        at: [times(0.5, plus(barrelR, wingSpread)), plus(hingeY, times(0.5, wingH)), 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "rectangle", width: wingWidth, depth: times(0.5, less(height, ring)) },
        matter: "plastic",
      },
      rightGrip: {
        on: "jawAngleRight",
        at: [times(-0.5, plus(barrelR, wingSpread)), plus(hingeY, times(0.5, wingH)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: wingWidth, depth: times(0.5, less(height, ring)) },
        matter: "plastic",
      },
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}

function declareBobbyPinPart(
  params: Extract<AutoMovieArchetypeHairClip.IPartParams, { kind: "bobbyPin" }>,
  reference: typeof AutoMovieArchetypeHairClip.REFERENCE.bobbyPin,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      width: reference.width,
      length: reference.length,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.build, params.crimp],
  );
  const { crimps } = { ...HAIR_CLIP_BUILDS.bobbyPin, ...params.build };
  const colors = { ...HAIR_CLIP_COLORS, ...params.colors };
  const { width, length, thickness } = size;

  const tube: Measure = times(0.5, thickness);
  const half: Measure = times(0.5, width);
  const crimp: Measure = params.crimp ?? times(0.3, width);

  return declareObjectPart({
    kg,
    pieces: {
      wire: {
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            { x: half, y: length, z: 0 },
            { center: { x: 0, y: half }, radii: { x: half, y: half }, from: 0, to: -180 },
            ...crimps.map(({ along, inward }) => ({
              x: less(times(inward, crimp), half),
              y: times(along, length),
              z: 0,
            })),
          ],
        },
        matter: "steel",
        volume: product<string>(Math.PI, tube, tube, times(2, length)),
        color: colors.wire,
        at: [0, tube, 0],
        turn: tilted("x", 90),
      },
    },
    sites: {
      grip: {
        at: [0, tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "span", length: width, radius: tube },
        matter: "steel",
      },
      tip: {
        at: [0, tube, length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}

function declareHeadbandPart(
  params: Extract<AutoMovieArchetypeHairClip.IPartParams, { kind: "headband" }>,
  reference: typeof AutoMovieArchetypeHairClip.REFERENCE.headband,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      width: reference.width,
      height: reference.height,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.build],
  );
  const { closing } = { ...HAIR_CLIP_BUILDS.headband, ...params.build };
  const colors = { ...HAIR_CLIP_COLORS, ...params.colors };
  const { width, height, thickness } = size;

  const tube: Measure = times(0.5, thickness);
  const rx: Measure = plus(times(0.5, width), tube);
  const ry: Measure = plus(height, tube);
  const rad: number = (closing * Math.PI) / 180;
  const centerY: Measure = plus(times(Math.sin(rad), ry), tube);
  const tipX: Measure = times(Math.cos(rad), rx);

  return declareObjectPart({
    kg,
    pieces: {
      arch: {
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: rx, y: ry },
              from: -closing,
              to: 180 + closing,
            },
          ],
        },
        matter: "plastic",
        volume: product<string>(Math.PI, tube, tube, plus(rx, ry), 2),
        color: colors.band,
        at: [0, centerY, 0],
      },
    },
    sites: {
      leftTip: {
        at: [tipX, tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "plastic",
      },
      rightTip: {
        at: [times(-1, tipX), tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "plastic",
      },
      wear: {
        at: [0, plus(centerY, height), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
