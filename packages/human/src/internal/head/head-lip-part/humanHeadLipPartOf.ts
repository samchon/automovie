import {
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
  AutoMovieGeometryViewParameter,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadLipContact,
  IAutoMovieLoftSectionFrame,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanHeadLipContactCreate } from "../head-lip-contact/humanHeadLipContactCreate";
import { HUMAN_MOUTH_PITCH } from "../mouth/HUMAN_MOUTH_PITCH";
import { humanHeadLipCorner } from "./humanHeadLipCorner";

/**
 * Draw one lip; its planes remain parallel while their centres follow the
 * contact and border. The tree must preserve these actual planes, rather than
 * reinterpret this axis as a rotation-minimizing path.
 *
 * @param plan Common border datums and public distances, calibration mm.
 * @param upper Whether to author the upper lip.
 * @param mass The identical original material parent.
 * @param attachment One native contact field borrowed by both lips.
 * @returns The original lip source, retaining its actual parent callback.
 */
export function humanHeadLipPartOf(
  plan: IAutoMovieHumanHeadLayout,
  upper: boolean,
  mass: IAutoMovieViewPart,
  attachment: IAutoMovieHumanHeadLipContact.IContact = humanHeadLipContactCreate(
    mass,
    plan.stomion,
  ),
): IAutoMovieViewPart {
  const half: number = plan.mouthWidth;
  // Keep the cheek contact on a regular section. Only the hidden root
  // reaches the two poles, one root inset beyond each mouth corner.
  const extent: number = half + INSET;
  const height: number = upper ? plan.upperLip : plan.lowerLip;
  const relief: number = upper ? plan.lips.upper : plan.lips.lower;
  const ratio: number = plan.sex === 1 ? 11.8 / 48.1 : 13.3 / 50.9;
  const peak: number = ratio * half;
  function theta(s: number): number {
    return Math.acos(Math.max(-1, Math.min(1, -s / extent)));
  }
  const xs: number[] = [0, theta(-peak), Math.PI / 2, theta(peak), Math.PI];
  const base: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    xs,
    [0, 0, height, 0, 0],
  );
  const unit: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    xs,
    [0, 1, 0, 1, 0],
  );
  const bowHeight: number =
    -AutoMovieGeometryNaturalSpline.derivative(base, xs[3]!)[0] /
    AutoMovieGeometryNaturalSpline.derivative(unit, xs[3]!)[0];
  const bow: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    xs,
    [0, bowHeight, height, bowHeight, 0],
  );
  const angles: number[] = Array.from(
    { length: INTERVALS + 1 },
    (_: unknown, i: number): number => (Math.PI * i) / INTERVALS,
  );
  const lower: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    angles,
    angles.map((angle: number, i: number): number =>
      i === 0 || i === INTERVALS ? 0 : height * Math.sin(angle),
    ),
  );
  /**
   * The support height in the engine's two-pole parameter.
   */
  function border(s: number): number {
    return Math.abs(s) >= extent
      ? 0
      : AutoMovieGeometryNaturalSpline.evaluate(upper ? bow : lower, theta(s));
  }
  if (attachment.parent !== mass)
    throw new Error("Lip contact belongs to a different material parent");
  const sites: Map<number, string> = new Map();
  for (let i: number = 0; i <= INTERVALS; i++)
    sites.set(
      i === INTERVALS / 2 ? 0 : -extent * Math.cos((Math.PI * i) / INTERVALS),
      `lip.${upper ? "upper" : "lower"}.${i}`,
    );
  sites.set(-half, "cheilion.right");
  sites.set(half, "cheilion.left");
  const start: number = Math.max(peak, half - INSET);
  sites.set(-start, "lip.root.right");
  sites.set(start, "lip.root.left");
  sites.set(0, upper ? "labrale.superius" : "labrale.inferius");
  // Border sites do not resample or redefine the borrowed contact field.
  sites.set(
    -peak,
    upper ? "crista.philtri.right" : "lip.lower.philtral-alignment.right",
  );
  sites.set(
    peak,
    upper ? "crista.philtri.left" : "lip.lower.philtral-alignment.left",
  );
  const stations: number[] = [...sites.keys()].sort(
    (a: number, b: number): number => a - b,
  );
  /**
   * Supporting curve at every named section, handed unchanged to the engine.
   */
  function outline(read: (s: number) => number): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (station: number): IAutoMovieViewPart.IKnot => ({
          site: sites.get(station)!,
          station,
          value: station === -extent || station === extent ? 0 : read(station),
        }),
      ),
    };
  }
  const support: IAutoMovieViewPart.IOutline = outline(
    (s: number): number => border(s) / 2,
  );
  const preparedResult: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create(support, {
      bottom: -extent,
      top: extent,
    });
  if (!preparedResult.success)
    throw new Error(`Lip border source: ${humanResultReason(preparedResult)}`);
  const prepared: IAutoMovieViewOutline.IOutline = preparedResult.value;
  const sign: number = upper ? 1 : -1;
  let cachedStation: number | undefined;
  let cachedSection: IAutoMovieHumanHeadLipContact.ISection | undefined;

  /**
   * Retain just the last actual section for paired value/jet and polar reads.
   */
  function section(
    s: number,
  ): IAutoMovieHumanHeadLipContact.ISection {
    if (s === cachedStation && cachedSection !== undefined)
      return cachedSection;
    const ownResult = AutoMovieGeometryViewOutlineRead.at(prepared, s);
    if (!ownResult.success)
      throw new Error(`Lip border: ${humanResultReason(ownResult)}`);
    const own = ownResult.value;
    cachedSection = attachment.section(
      s,
      2 * own.value,
      sign,
      own.stationJet === null
        ? null
        : [2 * own.stationJet[0], 2 * own.stationJet[1]],
    );
    cachedStation = s;
    return cachedSection;
  }
  function corner(side: 1 | -1): ReturnType<typeof humanHeadLipCorner> {
    const inner = section(side * start).jet;
    if (inner === null)
      throw new Error("Lip root requires a regular contact jet");
    return humanHeadLipCorner(
      inner,
      attachment,
      side * start,
      side * half,
      relief * Math.sin(theta(side * half)),
      INSET,
      sign * border(side * half) / 2,
    );
  }
  // Reserve the aperture the oral seam closes at rest. The opposing lips
  // must not both consume the same host strip before the mouth is cut.
  function margin(s: number): number {
    const radius: number = border(s) / 2;
    return radius - Math.min(HUMAN_MOUTH_PITCH, radius / 2);
  }
  const left = corner(1);
  const right = corner(-1);
  function physicalAt(s: number): IAutoMovieHumanHeadLipContact.FrameJet {
    if (s > start) return left(s);
    if (s < -start) return right(s);
    return section(s).jet;
  }
  const axis: IAutoMovieViewAxis.IAxis = {
    at: (s: number): IAutoMovieLoftSectionFrame =>
      Math.abs(s) <= start ? section(s).frame : physicalAt(s)!.value,
    jet: (
      s: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): ReturnType<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>> => {
      const physical: ReturnType<
        NonNullable<IAutoMovieViewAxis.IAxis["jet"]>
      > = physicalAt(s);
      if (physical === null) return null;
      const inverse: [number, number] | null =
        parameter === undefined
          ? [1, 0]
          : AutoMovieGeometryViewParameter.inverseJet(parameter, s);
      if (inverse === null) return null;
      const first: IAutoMovieLoftSectionFrame = {
        origin: [0, 0, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      };
      const second: IAutoMovieLoftSectionFrame = {
        origin: [0, 0, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      };
      for (const key of ["origin", "u", "v"] as const)
        for (let i: number = 0; i < 3; i++) {
          first[key][i] = physical.first[key][i]! * inverse[0];
          second[key][i] =
            physical.second[key][i]! * inverse[0] ** 2 +
            physical.first[key][i]! * inverse[1];
        }
      return { value: physical.value, first, second };
    },
  };
  return {
    name: upper ? "lip.upper" : "lip.lower",
    axis,
    stations,
    front: {
      positive: upper ? support : outline(margin),
      negative: outline((s: number): number =>
        upper ? -margin(s) : -border(s) / 2,
      ),
    },
    side: {
      positive: outline((s: number): number => relief * Math.sin(theta(s))),
      negative: outline((s: number): number => -INSET * Math.sin(theta(s))),
    },
    fullness: {
      kind: "shoulder",
      shoulder: {
        knots: [-extent, extent].map(
          (station: number): IAutoMovieViewPart.IKnot => ({
            site: "lip.section",
            station,
            value: AutoMovieGeometryViewSection.ELLIPSE,
          }),
        ),
      },
    },
    pole: "both",
    order: 32,
    samples: 128,
  };
}

/**
 * Hidden depth inside the face, mm; the existing lip-root construction
 * allowance.
 */
const INSET: number = 3;

/**
 * Angular intervals in the pole parameter; the named peaks and centre are
 * included independently.
 */
const INTERVALS: number = 24;
