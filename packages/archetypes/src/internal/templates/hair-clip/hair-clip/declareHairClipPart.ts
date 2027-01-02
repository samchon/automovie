import { HAIR_CLIP_REFERENCE } from "./HAIR_CLIP_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../../../templates/props/AutoMovieArchetypeHairClip";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ellipsePoint } from "../object-parts/ellipsePoint";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { withDraw } from "../part-templates/withDraw";
import { geared } from "../rig-ties/geared";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { CLAW_CLIP_DRAW } from "./CLAW_CLIP_DRAW";
import { HAIR_CLIP_BUILDS } from "./HAIR_CLIP_BUILDS";
import { HAIR_CLIP_COLORS } from "./HAIR_CLIP_COLORS";
import { HAIR_CLIP_DRESS } from "./HAIR_CLIP_DRESS";
import { HAIR_CLIP_LIMITS } from "./HAIR_CLIP_LIMITS";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";
import { bobbyPinDraw } from "./bobbyPinDraw";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The pin bends over its half round. The band bends on both sides of its crown. */
function spreadBend(
  part: "wire" | "arch",
  sag: Measure,
  length: Measure,
  start?: Measure,
): Pick<IObjectPart, "bends" | "rig"> {
  return {
    bends: [{
      form: "free",
      part,
      bend: {
        id: "spreadBend",
        about: { x: 0, y: 0, z: part === "wire" ? -1 : 1 },
        ...(start === undefined ? {} : { start, length }),
        longest: { operator: "/", left: length, right: 8 },
        halvings: 3,
        sag,
        held: part === "wire" ? "last" : 0.5,
        by: { coordinate: { of: "spread" }, full: 1 },
      },
    }],
    rig: {
      channels: [{ id: "spread", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    },
  };
}

/** Declare a claw clip, bobby pin or headband standing on `y = 0`. */
export function declareHairClipPart(
  params: AutoMovieArchetypeHairClip.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHairClip.REFERENCE = HAIR_CLIP_REFERENCE;
  if (params.kind === "bobbyPin") {
    return declareBobbyPinPart(params, reference.bobbyPin);
  }
  if (params.kind === "headband") {
    return declareHeadbandPart(params, reference.headband);
  }
  return declareClawClipPart(params, reference.clawClip);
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
  const { mass: _referenceMass, ...main } = size;
  const { mass: _weight, ...limits } = HAIR_CLIP_LIMITS.clawClip.limits ?? {};
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const jawAngle = quantity("jawAngle");

  const tube: Measure = times(0.5, thickness);
  const barrelR: Measure = times(build.barrel, tube);
  const ring = quantity("ring");
  const wingWidth = quantity("wingWidth");
  const wingSpread = quantity("wingSpread");
  const rise: Measure = times(0.5, ring);
  const centre: Measure = plus(tube, rise);
  const hingeY: Measure = plus(centre, rise);
  const toothRx: Measure = less(times(0.5, width), tube);
  const beam = ellipsePoint("clawClip", toothRx, rise, 45);
  const wingH: Measure = less(height, hingeY);
  const wingRun: Measure = less(wingSpread, barrelR);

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
        color: colors.jaws,
        at: [0, 0, times(share, depth)],
        on,
      };
    });
    if (teeth.length > 1) {
      const firstZ: Measure = times(teeth[0]!, depth);
      const lastZ: Measure = times(teeth[teeth.length - 1]!, depth);
      const beamX: Measure = times(sign, beam.x);
      const beamY: Measure = plus(centre, beam.y);
      pieces[`beam${side}`] = {
        shape: {
          type: "path",
          radius: tube,
          round: true,
          points: [
            { x: beamX, y: beamY, z: firstZ },
            { x: beamX, y: beamY, z: lastZ },
          ],
        },
        matter: "plastic",
        color: colors.jaws,
        on,
      };
    }
    // Local X follows the barrel. Local Z joins the two ends of the inner face.
    const span: Measure = { dimension: "wingSpan" };
    const widthOfWing: Measure = { dimension: "wingWidth" };
    const stock: Measure = { dimension: "wingThickness" };
    const outer: Measure = times(sign, times(0.5, stock));
    pieces[`wing${side}`] = boxPiece([widthOfWing, stock, span], {
      matter: "plastic",
      color: colors.jaws,
      at: [times(sign, barrelR), hingeY, 0],
      facing: { out: [wingH, times(sign, less(barrelR, wingSpread)), 0], along: [0, 0, 1] },
      mount: [0, times(-1, outer), times(-0.5, span)],
      sizing: {
        bindings: {
          wingRise: wingH, wingRun, wingWidth, wingThickness: thickness,
          gripDepth: times(0.5, less(height, ring)),
        },
        draw: {
          family: "clawClipWing",
          units: {
            wingRise: "m", wingRun: "m", wingSpan: "m",
            wingWidth: "m", wingThickness: "m", gripDepth: "m",
          },
          laws: { wingSpan: { type: "distance", offsets: ["wingRise", "wingRun"] } },
        },
      },
      sites: {
        [side === "Left" ? "leftGrip" : "rightGrip"]: {
          at: [0, outer, 0],
          facing: { out: [0, sign, 0], along: [1, 0, 0] },
          surface: { type: "rectangle", width: widthOfWing, depth: { dimension: "gripDepth" } },
          matter: "plastic",
        },
      },
      on,
    });
  }

  const clip = declareObjectPart({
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
      symmetries: sidesAlike([
        ["jawAngle", "jawAngleRight"],
        ["leftGrip", "rightGrip"],
      ]),
      couplings: [geared("jawAngleRight", "jawAngle", 1)],
    },
    sites: {
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
  return withDraw(beam.bind(clip), {
    draw: {
      ...CLAW_CLIP_DRAW,
      limits: { ...limits, ...CLAW_CLIP_DRAW.limits },
    },
    bindings: {
      ...main,
      ...(params.ring === undefined ? {} : { ring: params.ring }),
      ...(params.wingWidth === undefined ? {} : { wingWidth: params.wingWidth }),
      ...(params.wingSpread === undefined ? {} : { wingSpread: params.wingSpread }),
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
  const { mass: _referenceMass, ...main } = size;
  const { mass: _weight, ...limits } = HAIR_CLIP_LIMITS.bobbyPin.limits ?? {};
  const draw = bobbyPinDraw(crimps);
  const width = quantity("width");
  const length = quantity("length");
  const thickness = quantity("thickness");

  const tube: Measure = times(0.5, thickness);
  const half: Measure = times(0.5, width);
  const crimp = quantity("crimp");
  const bendLength: Measure = times(Math.PI, half);

  const pin = declareObjectPart({
    kg,
    ...(params.spread === undefined
      ? {}
      : spreadBend("wire", quantity("spreadSag"), bendLength, less(length, half))),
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
        color: colors.wire,
        at: [0, tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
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
  return withDraw(pin, {
    draw: {
      ...draw,
      units: { ...HAIR_CLIP_UNITS, spreadSag: "m" },
      limits: { ...limits, ...draw.limits },
    },
    bindings: {
      ...main,
      ...(params.crimp === undefined ? {} : { crimp: params.crimp }),
      ...(params.spread === undefined ? {} : { spreadSag: params.spread }),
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
  const { mass: _referenceMass, ...main } = size;
  const { mass: _weight, ...limits } = HAIR_CLIP_LIMITS.headband.limits ?? {};
  const width = quantity("width");
  const height = quantity("height");
  const thickness = quantity("thickness");

  const tube: Measure = times(0.5, thickness);
  const rx: Measure = plus(times(0.5, width), tube);
  const ry: Measure = plus(height, tube);
  const tip = ellipsePoint("headband", rx, ry, closing);
  const centerY: Measure = plus(tip.y, tube);

  const end = (sign: 1 | -1): IObjectPart.ISite => ({
    at: [times(sign, tip.x), times(-1, tip.y), 0],
    facing: { out: [sign, 0, 0], along: [0, 1, 0] },
    surface: { type: "span", length: thickness, radius: tube },
    matter: "plastic",
  });
  const band = declareObjectPart({
    ...(params.spread === undefined
      ? { rig: { symmetries: sidesAlike([["leftTip", "rightTip"]]) } }
      : spreadBend("arch", quantity("spreadSag"), times(2, height))),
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
              from: times(-1, closing),
              to: plus(180, closing),
            },
          ],
        },
        matter: "plastic",
        color: colors.band,
        at: [0, centerY, 0],
        sites: {
          leftTip: end(1),
          rightTip: end(-1),
          wear: {
            at: [0, height, 0],
            turn: OBJECT_TURNS.Y_TO_NEG_Y,
            surface: { type: "point" },
            matter: "plastic",
          },
        },
      },
    },
  });
  return withDraw(tip.bind(band), {
    draw: {
      family: "hairClip",
      units: { ...HAIR_CLIP_UNITS, spreadSag: "m" },
      limits,
    },
    bindings: {
      ...main,
      ...(params.spread === undefined ? {} : { spreadSag: params.spread }),
    },
  });
}
