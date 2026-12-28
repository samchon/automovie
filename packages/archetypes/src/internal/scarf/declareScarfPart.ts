import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";
import { SCARF_LOOK } from "./SCARF_LOOK";
import { SCARF_TURNS } from "./SCARF_TURNS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const SIDE: number = Math.SQRT2 - 1;
const SECTION = [
  { x: 1, y: -SIDE },
  { x: 1, y: SIDE },
  { x: SIDE, y: 1 },
  { x: -SIDE, y: 1 },
  { x: -1, y: SIDE },
  { x: -1, y: -SIDE },
  { x: -SIDE, y: -1 },
  { x: SIDE, y: -1 },
] as const;

/** Declare a woven scarf lying flat or worn round a neck (`drapedOpen`, `singleLoop`, `parisKnot`). */
export function declareScarfPart(
  params: AutoMovieArchetypeScarf.IPartParams,
  reference: typeof AutoMovieArchetypeScarf.REFERENCE,
): IAutoMoviePartAssembly {
  const drape: AutoMovieArchetypeScarf.Drape = params.drape ?? "flat";
  const color: string = params.color ?? SCARF_LOOK.color;
  if (drape === "flat") {
    const ref = reference.flat;
    const length: Measure = params.length ?? ref.length;
    const width: Measure = params.width ?? ref.width;
    const thickness: Measure = params.thickness ?? ref.thickness;
    const arealMass: number = params.arealMass ?? ref.arealMass;
    const kg: number | undefined =
      params.kg ??
      (typeof length === "number" && typeof width === "number"
        ? length * width * arealMass
        : undefined);
    const halfT: Measure = times(0.5, thickness);
    return declareObjectPart({
      kg,
      pieces: {
        panel: boxPiece([width, thickness, length], {
          matter: "fabric",
          color,
          at: [0, halfT, 0],
          ...(params.sheet !== undefined ? { yields: { type: "sheet", ...params.sheet } } : {}),
        }),
      },
      sites: {
        wear: {
          at: [0, 0, 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          surface: { type: "point" },
          matter: "fabric",
        },
        neckFront: {
          at: [times(0.5, width), halfT, times(0.25, length)],
          turn: OBJECT_TURNS.Y_TO_POS_X,
          surface: { type: "span", length: thickness, radius: halfT },
          matter: "fabric",
        },
        knot: {
          at: [times(0.5, width), halfT, times(-0.25, length)],
          turn: OBJECT_TURNS.Y_TO_POS_X,
          surface: { type: "span", length: thickness, radius: halfT },
          matter: "fabric",
        },
        leftTail: {
          at: [0, halfT, times(0.5, length)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          surface: { type: "span", length: width, radius: halfT },
          matter: "fabric",
        },
        rightTail: {
          at: [0, halfT, times(-0.5, length)],
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
          surface: { type: "span", length: width, radius: halfT },
          matter: "fabric",
        },
      },
    });
  }

  const ref = reference[drape];
  const open: boolean = drape === "drapedOpen";
  const knotted: boolean = drape === "parisKnot";
  const turn: number = (params.drape !== "flat" ? params.turn : undefined) ?? SCARF_TURNS[drape];
  const length: Measure = params.length ?? ref.length;
  const width: Measure = params.width ?? ref.width;
  const thickness: Measure = params.thickness ?? ref.thickness;
  const arealMass: number = params.arealMass ?? ref.arealMass;
  const neckRadius: Measure =
    (params.drape !== "flat" ? params.neckRadius : undefined) ?? ref.neckRadius;
  const gatherDiameter: Measure =
    (params.drape !== "flat" ? params.gatherDiameter : undefined) ?? ref.gatherDiameter;
  const tailWidth: Measure =
    (params.drape !== "flat" ? params.tailWidth : undefined) ?? ref.tailWidth;
  const leftTailLength: Measure =
    (params.drape !== "flat" ? params.leftTailLength : undefined) ?? ref.leftTailLength;
  const knotSize: Measure =
    (params.drape === "parisKnot" ? params.knotSize : undefined) ??
    (drape === "parisKnot" ? reference.parisKnot.knotSize : 0.06);
  const knotCut: Measure =
    (params.drape === "parisKnot" ? params.knotCut : undefined) ?? times(0.125, knotSize);

  const roll: Measure = times(0.5, gatherDiameter);
  const round: Measure = plus(neckRadius, roll);
  const wound: Measure = times(turn * (Math.PI / 180), round);
  const rightTailLength: Measure = less(less(length, wound), leftTailLength);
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
  const opening: number = 180 - turn / 2;
  const kg: number | undefined =
    params.kg ??
    (typeof length === "number" && typeof width === "number"
      ? length * width * arealMass
      : undefined);

  const pieces: Record<string, IObjectPart.IPiece> = {
    roll: {
      shape: {
        type: "ring",
        profile: SECTION.map(({ x, y }) => ({
          x: plus(round, times(x, roll)),
          y: times(y, roll),
        })),
        segments: 24,
        radii: "face",
        ...(open ? { arc: { from: 90 + opening, to: 450 - opening } } : {}),
      },
      matter: "fabric",
      volume: product<string>(Math.PI, roll, roll, wound),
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
      volume: product<string>(knotSize, knotSize, knotSize, 0.9),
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
    const rad: number = (sign * opening * Math.PI) / 180;
    const tailX: Measure = open
      ? times(Math.sin(rad), round)
      : knotted
        ? 0
        : times(0.5 * sign, tailWidth);
    const tailZ: Measure = open
      ? times(Math.cos(rad), round)
      : knotted
        ? plus(front, times(0.5 * sign, tailDepth))
        : front;
    const centerY: Measure = less(rootY, times(0.5, tailLen));
    pieces[`${side}-tail`] = boxPiece([tailWidth, tailLen, tailDepth], {
      matter: "fabric",
      color,
      at: [tailX, centerY, tailZ],
      ...(open ? { turn: tilted("y", sign * opening) } : {}),
      ...(params.sheet !== undefined ? { yields: { type: "sheet", ...params.sheet } } : {}),
    });
    sites[`${side}Root`] = {
      at: [tailX, rootY, tailZ],
      surface: { type: "point" },
      matter: "fabric",
    };
    sites[`${side}Tail`] = {
      at: [tailX, less(rootY, tailLen), tailZ],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "span", length: tailWidth, radius: times(0.5, tailDepth) },
      matter: "fabric",
    };
  }

  if (knotted) {
    sites["knot"] = {
      at: [0, rollY, plus(front, halfKnot)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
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

  return declareObjectPart({ kg, pieces, sites });
}
