import { NECKTIE_REFERENCE } from "./NECKTIE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../../../templates/props/AutoMovieArchetypeNecktie";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { NECKTIE_COLORS } from "./NECKTIE_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const BULGE_DEFAULT: number = 3;

/** Declare a necktie or bow tie standing on its lowest point, front toward `+Z`. */
export function declareNecktiePart(
  params: AutoMovieArchetypeNecktie.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeNecktie.REFERENCE = NECKTIE_REFERENCE;
  const kind: AutoMovieArchetypeNecktie.Kind = params.kind ?? "necktie";
  if (kind === "bowtie") {
    return declareBowtiePart(
      params.kind === "bowtie" ? params : { ...params, kind: "bowtie" },
      reference.bowtie,
    );
  }
  return declareLongNecktiePart(
    params.kind === "necktie" ? params : { ...params, kind: "necktie" },
    reference.necktie,
  );
}

function declareLongNecktiePart(
  params: Extract<AutoMovieArchetypeNecktie.IPartParams, { kind?: "necktie" }>,
  reference: typeof AutoMovieArchetypeNecktie.REFERENCE.necktie,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: reference.length,
      bladeWidth: reference.bladeWidth,
      tailWidth: reference.tailWidth,
      knotDrop: reference.knotDrop,
      knotSize: reference.knotSize,
      collarRadius: reference.collarRadius,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.knotBase, params.tailRise, params.bulge],
  );
  const colors = { ...NECKTIE_COLORS, ...params.colors };
  const bulge: number = params.bulge ?? BULGE_DEFAULT;
  const { length, bladeWidth, tailWidth, knotDrop, knotSize, collarRadius, thickness } = size;

  const tube: Measure = times(0.5, thickness);
  const wide: Measure = times(0.5, bladeWidth);
  const tail: Measure = times(0.5, tailWidth);
  const knot: Measure = times(0.5, knotSize);
  const neck: Measure = times(0.5, params.knotBase ?? times(0.5, knotSize));
  const rise: Measure = params.tailRise ?? wide;
  const knotBottom: Measure = less(length, knotSize);
  const loopY: Measure = less(length, knot);

  return declareObjectPart({
    kg,
    pieces: {
      wideBlade: {
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: 0 },
            { x: wide, y: wide },
            { x: neck, y: knotBottom },
            { x: times(-1, neck), y: knotBottom },
            { x: times(-1, wide), y: wide },
          ],
          depth: thickness,
        },
        matter: "fabric",
        color: colors.blade,
        at: [0, knotBottom, 0],
        mount: [0, knotBottom, 0],
        on: "knotDrop",
        sites: {
          wideBlade: {
            at: [0, plus(wide, neck), tube],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
            surface: { type: "span", length: neck, radius: tube },
            matter: "fabric",
          },
        },
        ...(params.sheet !== undefined
          ? { yields: { type: "sheet", along: "y", ...params.sheet } }
          : {}),
      },
      tail: {
        shape: {
          type: "extrusion",
          outer: [
            { x: times(-1, tail), y: rise },
            { x: tail, y: rise },
            { x: neck, y: knotBottom },
            { x: times(-1, neck), y: knotBottom },
          ],
          depth: thickness,
        },
        matter: "fabric",
        color: colors.tail,
        at: [0, knotBottom, times(-1, thickness)],
        mount: [0, knotBottom, 0],
        sites: {
          narrowBlade: {
            at: [0, plus(rise, neck), times(-1, tube)],
            turn: OBJECT_TURNS.Y_TO_NEG_Z,
            surface: { type: "span", length: neck, radius: tube },
            matter: "fabric",
          },
        },
        on: "knotDrop",
        ...(params.sheet !== undefined
          ? { yields: { type: "sheet", along: "y", ...params.sheet } }
          : {}),
      },
      knot: {
        shape: {
          type: "loft",
          outer: [
            chamferedSection<string>("xz", knotBottom, neck, thickness, tube),
            chamferedSection<string>("xz", length, knot, times(scaled<never>(0.5, bulge), thickness), tube),
          ],
        },
        matter: "fabric",
        color: colors.knot,
        on: "knotDrop",
      },
      loop: {
        shape: { type: "torus", radius: collarRadius, tube: thickness },
        matter: "fabric",
        color: colors.loop,
        at: [0, loopY, 0],
        mount: [0, 0, collarRadius],
        ...(params.collar !== undefined ? { yields: { type: "cord", matter: params.collar } } : {}),
      },
    },
    moves: {
      knotDrop: {
        type: "slide",
        at: [0, loopY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, knotDrop],
      },
    },
    sites: {
      wear: {
        at: [0, loopY, times(-1, collarRadius)],
        surface: { type: "point" },
        matter: "fabric",
      },
      knot: {
        on: "knotDrop",
        at: [0, loopY, times(scaled<never>(0.5, bulge), thickness)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: knotSize, radius: times(0.5, plus(knot, neck)) },
        matter: "fabric",
      },
    },
  });
}

function declareBowtiePart(
  params: Extract<AutoMovieArchetypeNecktie.IPartParams, { kind: "bowtie" }>,
  reference: typeof AutoMovieArchetypeNecktie.REFERENCE.bowtie,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      wingSpan: reference.wingSpan,
      wingHeight: reference.wingHeight,
      knotSize: reference.knotSize,
      collarRadius: reference.collarRadius,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.knotHeight, params.wingNeck],
  );
  const colors = { ...NECKTIE_COLORS, ...params.colors };
  const { wingSpan, wingHeight, knotSize, collarRadius, thickness } = size;

  const halfSpan: Measure = times(0.5, wingSpan);
  const halfHeight: Measure = times(0.5, wingHeight);
  const knot: Measure = times(0.5, knotSize);
  const knotHeight: Measure = params.knotHeight ?? times(0.5, wingHeight);
  const knotReach: Measure = times(0.5, knotHeight);
  const neckReach: Measure = times(0.5, params.wingNeck ?? times(0.25, wingHeight));
  const collarZ: Measure = times(-1, plus(collarRadius, thickness));

  const wing = (sign: 1 | -1): IObjectPart.IPiece => {
    const inner: Measure = times(scaled<never>(0.5, sign), knotSize);
    const outer: Measure = times(sign, halfSpan);
    const pts = [
      { x: inner, y: less(halfHeight, neckReach) },
      { x: outer, y: 0 },
      { x: outer, y: wingHeight },
      { x: inner, y: plus(halfHeight, neckReach) },
    ];
    return {
      shape: {
        type: "extrusion",
        outer: sign === 1 ? pts : [...pts].reverse(),
        depth: thickness,
      },
      matter: "fabric",
      color: colors.wing,
      at: [inner, halfHeight, 0],
      mount: [inner, halfHeight, 0],
      sites: {
        [sign === 1 ? "leftWingGrip" : "rightWingGrip"]: {
          at: [outer, halfHeight, 0],
          facing: { out: [sign, 0, 0], along: [0, 1, 0] },
          surface: { type: "span", length: wingHeight, radius: times(0.5, thickness) },
          matter: "fabric",
        },
      },
      ...(params.sheet !== undefined
        ? { yields: { type: "sheet", along: "x", ...params.sheet } }
        : {}),
    };
  };

  return declareObjectPart({
    kg,
    rig: { symmetries: sidesAlike([["leftWingGrip", "rightWingGrip"]]) },
    pieces: {
      leftWing: wing(1),
      rightWing: wing(-1),
      knot: {
        shape: {
          type: "loft",
          outer: [
            chamferedSection<string>("xz", less(halfHeight, knotReach), knot, thickness, times(0.5, thickness)),
            chamferedSection<string>("xz", plus(halfHeight, knotReach), knot, thickness, times(0.5, thickness)),
          ],
        },
        matter: "fabric",
        color: colors.bowKnot,
      },
      band: {
        shape: { type: "torus", radius: collarRadius, tube: times(0.5, thickness) },
        matter: "fabric",
        color: colors.band,
        at: [0, halfHeight, plus(collarZ, collarRadius)],
        mount: [0, 0, collarRadius],
        ...(params.collar !== undefined ? { yields: { type: "cord", matter: params.collar } } : {}),
      },
    },
    sites: {
      wear: {
        at: [0, halfHeight, collarZ],
        surface: { type: "point" },
        matter: "fabric",
      },
      knot: {
        at: [0, halfHeight, thickness],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: knotSize, radius: knotReach },
        matter: "fabric",
      },
    },
  });
}
