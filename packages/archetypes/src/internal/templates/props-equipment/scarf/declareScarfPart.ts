import { SCARF_REFERENCE } from "./SCARF_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../../../templates/props/AutoMovieArchetypeScarf";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { quantity } from "../authored-measures/quantity";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ellipsePoint } from "../object-parts/ellipsePoint";
import { product } from "../object-parts/product";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { SCARF_LOOK } from "./SCARF_LOOK";
import { SCARF_TURNS } from "./SCARF_TURNS";
import { rollSection } from "./rollSection";
import { FLAT_SCARF_DRAW } from "./FLAT_SCARF_DRAW";
import { scarfDraw } from "./scarfDraw";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Declare a woven scarf lying flat or worn round a neck (`drapedOpen`, `singleLoop`, `parisKnot`). */
export function declareScarfPart(
  params: AutoMovieArchetypeScarf.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScarf.REFERENCE = SCARF_REFERENCE;
  const color: string = params.color ?? SCARF_LOOK.color;
  const cloth = reference[params.drape ?? "flat"];
  const bindings = {
    length: params.length ?? cloth.length,
    width: params.width ?? cloth.width,
    thickness: params.thickness ?? cloth.thickness,
    arealMass: params.arealMass ?? cloth.arealMass,
  };
  const length = quantity("length");
  const width = quantity("width");
  const thickness = quantity("thickness");
  const kg: Measure = params.kg ?? product<string>(length, width, quantity("arealMass"));
  if (
    params.drape !== "drapedOpen" &&
    params.drape !== "singleLoop" &&
    params.drape !== "parisKnot"
  ) {
    const halfT: Measure = times(0.5, thickness);
    const flat = declareObjectPart({
      kg,
      rig: { symmetries: sidesAlike([["leftTail", "rightTail"]], "z") },
      pieces: {
        panel: boxPiece([width, thickness, length], {
          matter: "fabric",
          color,
          mount: [0, times(-1, halfT), 0],
          sites: {
            wear: {
              at: [0, times(-1, halfT), 0],
              facing: { out: [0, -1, 0], along: [0, 0, 1] },
              surface: { type: "point" },
              matter: "fabric",
            },
            neckFront: {
              at: [times(0.5, width), 0, times(0.25, length)],
              facing: { out: [1, 0, 0], along: [0, 0, 1] },
              surface: { type: "span", length: thickness, radius: halfT },
              matter: "fabric",
            },
            knot: {
              at: [times(0.5, width), 0, times(-0.25, length)],
              facing: { out: [1, 0, 0], along: [0, 0, 1] },
              surface: { type: "span", length: thickness, radius: halfT },
              matter: "fabric",
            },
            leftTail: {
              at: [0, 0, times(0.5, length)],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
              surface: { type: "span", length: width, radius: halfT },
              matter: "fabric",
            },
            rightTail: {
              at: [0, 0, times(-0.5, length)],
              facing: { out: [0, 0, -1], along: [-1, 0, 0] },
              surface: { type: "span", length: width, radius: halfT },
              matter: "fabric",
            },
          },
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "z", ...params.sheet } }
            : {}),
        }),
      },
    });
    return AutoMovieArchetypePart.assemble({
      base: "drawn",
      uses: { drawn: AutoMovieArchetypePart.use(flat, { draw: FLAT_SCARF_DRAW, bindings }) },
      joins: {},
      ...forwarded("drawn", flat),
    });
  }

  const drape = params.drape;
  const ref = reference[drape];
  const open: boolean = drape === "drapedOpen";
  const knotted: boolean = drape === "parisKnot";
  const turn: number = params.turn ?? SCARF_TURNS[drape];
  const neckRadius = quantity("neckRadius");
  const gatherDiameter = quantity("gatherDiameter");
  const tailWidth = quantity("tailWidth");
  const leftTailLength = quantity("leftTailLength");
  const knotSize = quantity("knotSize");
  const knotCut = quantity("knotCut");
  const roll: Measure = times(0.5, gatherDiameter);
  const round = quantity("wrapRadius");
  const rightTailLength = quantity("rightTailLength");
  const tailDepth: Measure = {
    operator: "/",
    left: product<string>(width, thickness),
    right: tailWidth,
  };
  const halfKnot: Measure = times(0.5, knotSize);
  const front: Measure = knotted ? plus(neckRadius, halfKnot) : round;
  const underOffset: Measure = knotted ? halfKnot : roll;
  const longestTail: Measure = { operator: "max", left: leftTailLength, right: rightTailLength };
  const rollY: Measure = plus(underOffset, longestTail);
  const rootY: Measure = less(rollY, underOffset);
  const opening = difference<never>(180, scaled<never>(0.5, turn));

  const end = ellipsePoint("openScarf", round, round, opening);
  const pieces: Record<string, IObjectPart.IPiece> = {
    roll: {
      shape: {
        type: "ring",
        profile: [rollSection<string>(round, roll)],
        segments: 24,
        radii: "face",
        ...(open ? { arc: { from: sum<never>(90, opening), to: difference<never>(450, opening) } } : {}),
      },
      matter: "fabric",
      color,
      at: [0, rollY, 0],
    },
  };

  if (knotted) {
    pieces["knot"] = {
      shape: {
        type: "loft",
        outer: [
          chamferedSection<string>("xz", times(-1, halfKnot), halfKnot, halfKnot, knotCut),
          chamferedSection<string>("xz", halfKnot, halfKnot, halfKnot, knotCut),
        ],
      },
      matter: "fabric",
      color,
      at: [0, rollY, front],
    };
  }

  const sites: Record<string, IObjectPart.ISite> = {
    wear: {
      at: [0, rollY, 0],
      surface: { type: "point" },
      matter: "fabric",
    },
  };

  for (const { side, sign, tailLen } of [
    { side: "left", sign: 1 as const, tailLen: leftTailLength },
    { side: "right", sign: -1 as const, tailLen: rightTailLength },
  ]) {
    const tailX: Measure = open
      ? times(sign, end.y)
      : knotted
        ? 0
        : times(scaled<never>(0.5, sign), tailWidth);
    const tailZ: Measure = open
      ? end.x
      : knotted
        ? plus(front, times(scaled<never>(0.5, sign), tailDepth))
        : front;
    const halfTail: Measure = times(0.5, tailLen);
    pieces[`${side}-tail`] = boxPiece([tailWidth, tailLen, tailDepth], {
      matter: "fabric",
      color,
      at: [tailX, rootY, tailZ],
      mount: [0, halfTail, 0],
      sites: {
        [`${side}Tail`]: {
          at: [0, times(-1, halfTail), 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          surface: { type: "span", length: tailWidth, radius: times(0.5, tailDepth) },
          matter: "fabric",
        },
      },
      ...(params.sheet !== undefined
        ? { yields: { type: "sheet", along: "y", ...params.sheet } }
        : {}),
    });
    sites[`${side}Root`] = {
      at: [tailX, rootY, tailZ],
      surface: { type: "point" },
      matter: "fabric",
    };
  }

  if (knotted) {
    sites["knot"] = {
      at: [0, rollY, plus(front, halfKnot)],
      turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
      surface: { type: "span", length: knotSize, radius: halfKnot },
      matter: "fabric",
    };
  } else if (!open) {
    sites["neckFront"] = {
      at: [0, rollY, plus(round, roll)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "span", length: tailWidth, radius: roll },
      matter: "fabric",
    };
  }

  const scarf = declareObjectPart({ kg, pieces, sites });
  const bound = open ? end.bind(scarf) : scarf;
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(bound, {
        draw: scarfDraw(knotted, turn),
        bindings: {
          ...bindings,
          neckRadius: params.neckRadius ?? ref.neckRadius,
          gatherDiameter: params.gatherDiameter ?? ref.gatherDiameter,
          tailWidth: params.tailWidth ?? ref.tailWidth,
          leftTailLength: params.leftTailLength ?? ref.leftTailLength,
          ...(params.drape === "parisKnot" ? {
            knotSize: params.knotSize ?? reference.parisKnot.knotSize,
            ...(params.knotCut === undefined ? {} : { knotCut: params.knotCut }),
          } : {}),
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", bound),
  });
}
