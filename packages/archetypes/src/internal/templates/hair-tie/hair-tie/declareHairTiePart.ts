import { HAIR_TIE_REFERENCE } from "./HAIR_TIE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHairTie } from "../../../../templates/props/AutoMovieArchetypeHairTie";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { geared } from "../rig-ties/geared";
import { HAIR_TIE_LOOKS } from "./HAIR_TIE_LOOKS";
import { HAIR_TIE_UNITS } from "./HAIR_TIE_UNITS";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** An elastic hair band or scrunchie lying flat on `y = 0`, stretching apart along `X`. */
export function declareHairTiePart(
  params: AutoMovieArchetypeHairTie.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHairTie.REFERENCE = HAIR_TIE_REFERENCE;
  const kind: AutoMovieArchetypeHairTie.Kind = params.kind ?? "elasticBand";
  const { size, kg } = ownSizes(reference[kind], params, [params.widest]);
  const color: string = params.color ?? HAIR_TIE_LOOKS[kind].color;
  const { diameter, thickness, stretch } = size;
  const widest: Measure = params.widest ?? times(2.5, diameter);

  const tube: Measure = times(0.5, thickness);
  const radius: Measure = less(times(0.5, diameter), tube);
  // Each bend touches its radius at the middle of a side. The last vertex lies
  // on the tangent at the front or back, one half-side from the centre line.
  const bend = (from: number, to: number, on: string, sign: 1 | -1): IObjectPart.IPiece => ({
    sizing: {
      draw: {
        family: "hairTieBend",
        units: { radius: "m", tube: "m", end: "degrees", halfSide: "m" },
        laws: { halfSide: { type: "run", rise: "radius", angle: "end" } },
      },
      bindings: { radius, tube, end: 82.5 },
    },
    ports: {
      front: placedPort({ at: [times(sign, { dimension: "halfSide" }), 0, { dimension: "radius" }] }),
      back: placedPort({
        at: [times(sign, { dimension: "halfSide" }), 0, times(-1, { dimension: "radius" })],
      }),
    },
    shape: {
      type: "torus",
      radius: { dimension: "radius" },
      tube: { dimension: "tube" },
      arc: { from, to },
      segments: 11,
      radii: "face",
      round: true,
    },
    matter: "fabric",
    color,
    at: [0, tube, 0],
    on,
  });

  const strand = (name: "front" | "back") => ({
    from: { at: { use: "bendLeft", name } },
    to: { at: { use: "bendRight", name } },
    material: "fabric",
    ...(kg !== undefined ? { density: MATTER_DENSITIES.fabric } : {}),
    radius: tube,
    color,
  });
  const tie = declareObjectPart({
    kg,
    pieces: {
      bendLeft: bend(-82.5, 82.5, "stretch", 1),
      bendRight: bend(97.5, 262.5, "stretchRight", -1),
    },
    lines: { strandFront: strand("front"), strandBack: strand("back") },
    moves: {
      stretch: {
        type: "slide",
        at: [radius, tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [0, stretch],
      },
      stretchRight: {
        type: "slide",
        at: [times(-1, radius), tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, stretch],
        drive: "follower",
      },
    },
    rig: {
      symmetries: sidesAlike([
        ["stretch", "stretchRight"],
        ["leftStretchGrip", "rightStretchGrip"],
      ]),
      couplings: [geared("stretchRight", "stretch", 1)],
    },
    sites: {
      wristWear: {
        at: [0, tube, 0],
        surface: { type: "point" },
        matter: "fabric",
      },
      hairWear: {
        at: [0, tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "fabric",
      },
      leftStretchGrip: {
        on: "stretch",
        at: [radius, tube, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
      rightStretchGrip: {
        on: "stretchRight",
        at: [times(-1, radius), tube, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
      mouthGrip: {
        at: [0, tube, radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: thickness, radius: tube },
        matter: "fabric",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(tie, {
        draw: {
          family: "hairTie",
          units: HAIR_TIE_UNITS,
          constraints: [
            {
              terms: { diameter: 1, thickness: -1 },
              minimum: 0,
              open: "minimum",
              reason: "A loop has an opening inside its band.",
            },
            {
              terms: { widest: 1, diameter: -1, stretch: -2 },
              minimum: 0,
              reason: "A loop draws out no wider than its elastic gives.",
            },
          ],
          unseeded: "midpoint",
        },
        bindings: {
          diameter,
          thickness,
          stretch,
          widest,
          ...(kg !== undefined ? { mass: kg } : {}),
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", tie),
  });
}
