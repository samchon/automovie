import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative quadruped yoke and pack-frame equipment assembly.
 *
 * Exposes `hitch` for a yoke crossbeam and independently selectable `leftLoad`/`rightLoad`
 * support ports for a pack frame.
 */
export function declareQuadrupedEquipmentPart(input: {
  readonly yoke?: {
    readonly width: PartMeasure;
    readonly radius: PartMeasure;
    readonly hookOpening?: PartMeasure;
    readonly massKg?: number;
  };
  readonly pack?: {
    readonly length: PartMeasure;
    readonly width: PartMeasure;
    readonly thickness: PartMeasure;
    readonly halfSpan: PartMeasure;
    readonly massKg?: number;
  };
  readonly material?: string;
} = {}): IAutoMoviePartAssembly {
  const material: string = input.material ?? "wood";
  const hasYoke: boolean = input.yoke !== undefined;
  const hasPack: boolean = input.pack !== undefined || !hasYoke;
  const pack = input.pack ?? {
    length: 0.55,
    width: 0.3,
    thickness: 0.04,
    halfSpan: 0.28,
    massKg: 6,
  };

  const carrier = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    yokeMount: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    leftPadMount: partPort([pack.halfSpan, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    rightPadMount: partPort([scaled(-1, pack.halfSpan), 0, 0], "support", PART_FRAMES.Y_TO_NEG_X),
  });

  const uses: Record<string, IAutoMoviePartUse> = { carrier: A.use(carrier) };
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("carrier", "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};

  if (input.yoke !== undefined) {
    const y = input.yoke;
    const halfW = scaled(0.5, y.width);
    const beam = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: scaled(-1, halfW), outer: y.radius, inner: 0 },
            { y: halfW, outer: y.radius, inner: 0 },
          ],
        },
        material,
        color: "#7a5230",
        weight: { type: "measured", kg: y.massKg ?? 4 },
      },
      ports: {
        center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        hitch: partPort([0, 0, y.radius], "support", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        hitch: {
          frame: { xyz: [0, 0, y.radius], xyzw: PART_FRAMES.Y_TO_POS_Z },
          surface: { type: "round", radius: y.hookOpening ?? y.radius },
        },
      },
      drawing: dressOf(TACK_DRESSES.worn, "yoke-beam"),
    });
    uses["yokeBeam"] = A.use(beam);
    joins["yokeMount"] = A.fixed(A.ref("carrier", "yokeMount"), A.ref("yokeBeam", "center"));
    ports["hitch"] = A.ref("yokeBeam", "hitch");
    sites["hitch"] = A.ref("yokeBeam", "hitch");
  }

  if (hasPack) {
    const padHalfT = scaled(0.5, pack.thickness);
    const makePad = () =>
      A.leaf({
        element: {
          shape: {
            type: "box",
            width: pack.length,
            height: pack.thickness,
            depth: pack.width,
          },
          material,
          color: "#7a5230",
          weight: { type: "measured", kg: (pack.massKg ?? 6) * 0.5 },
        },
        ports: {
          inner: partPort([0, scaled(-1, padHalfT), 0], "base", PART_FRAMES.IDENTITY),
          load: partPort([0, padHalfT, 0], "support", PART_FRAMES.IDENTITY),
        },
        sites: {
          load: {
            frame: { xyz: [0, padHalfT, 0], xyzw: PART_FRAMES.IDENTITY },
            surface: { type: "rectangle", width: pack.length, depth: pack.width },
          },
        },
        drawing: APPARATUS_DRESSES.matY,
      });
    uses["leftPad"] = A.use(makePad());
    uses["rightPad"] = A.use(makePad());
    joins["leftPadMount"] = A.fixed(A.ref("carrier", "leftPadMount"), A.ref("leftPad", "inner"));
    joins["rightPadMount"] = A.fixed(A.ref("carrier", "rightPadMount"), A.ref("rightPad", "inner"));
    ports["leftLoad"] = A.ref("leftPad", "load");
    ports["rightLoad"] = A.ref("rightPad", "load");
    sites["leftLoad"] = A.ref("leftPad", "load");
    sites["rightLoad"] = A.ref("rightPad", "load");
  }

  return A.assemble({
    base: "carrier",
    uses,
    joins,
    ports,
    sites,
  });
}
