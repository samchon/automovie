import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanNose,
} from "@automovie/interface";

import { HUMAN_ALARE } from "./HUMAN_ALARE";
import { HUMAN_NOSTRIL_DROP } from "./HUMAN_NOSTRIL_DROP";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanNose } from "./IHumanNose";
import type { prepareHumanHeadLookup } from "./prepareHumanHeadLookup";
import { prepareHumanNostrilDrop } from "./prepareHumanNostrilDrop";

/**
 * The underside of the nose rises by so many degrees less than the line from the subnasale to
 * the tip, women then men. That line rises 38.6 and 35.5 degrees on the mean heads of this
 * package, the underside 25.2 and 23.9.
 *
 * @reference Arnett et al. (1999), Am J Orthod Dentofacial Orthop 116:239-253, 26 white women and 20 white men:
 *   the underside stands 103.5 and 106.4 degrees on the upper lip, whose border lies 3.7 and 3.3 mm before the
 *   subnasale and 13.6 and 16.9 mm under it, with heads held 3.5 degrees higher than level
 */
const UNDER: readonly [women: number, men: number] = [13.4, 11.6];
/**
 * Shares of the width of the nose that the columella between both nostrils and the wing beside each take, women then men:
 * 6.92 and 7.18 mm, and 4.74 and 4.99, of the mean widths 32.6 and 36.1. The nostril lies in the middle between them.
 */
const COLUMELLA: readonly [women: number, men: number] = [0.212, 0.199];
const BLADE: readonly [women: number, men: number] = [0.145, 0.138];
/**
 * The opening where the person states none: its length and its breadth as shares of the width of the nose, the angle in
 * degrees by which its front end leans to the midline, and its middle as a share of the way from the subnasale to the tip.
 *
 * Use the same sample for both diameters and the alar breadth. ESTIMATE: the
 * ratios of these adult means also size other noses. The inclination of
 * one opening and its position remain estimates. The survey gives the
 * angle between two openings.
 *
 * @reference https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE00556011
 *   Korean adults, 265 subjects. The two male lengths are 12.0 and 12.1 mm.
 */
const NOSTRIL = {
  length: [10.8 / 37.2, (12 + 12.1) / (2 * 40.7)],
  breadth: [6 / 37.2, 6.6 / 40.7],
  angle: 33,
  ahead: 0.325,
} as const;
/** Lay the frame of one person's nose by its landmarks on the midline and its own measures. */
export function layHumanNose(
  { sellion, subnasale, pronasale, noseRoot, noseWall, noseSide }:
    Pick<IHumanHead["landmarks"], "sellion" | "subnasale" | "pronasale"> &
    Partial<Pick<IHumanHead["landmarks"], "noseRoot" | "noseWall" | "noseSide">>,
  sex: IAutoMovieHumanBodyMeasures["sex"],
  { width, nostrilLength, nostrilBreadth, nostrilAngle = NOSTRIL.angle }: IAutoMovieHumanNose,
  front: IHumanHead["front"],
  notes?: IAutoMovieConstructionDiagnostic[],
  project?: ReturnType<typeof prepareHumanHeadLookup>["nasalSupport"],
  precision: number = 1,
): IHumanNose {
  const tolerance = SEEN * precision;
  const own: 0 | 1 = sex === "female" ? 0 : 1;
  const chord: number = AutoMovieGeometryMath.atan2(
    pronasale[1] - subnasale[1],
    pronasale[2] - subnasale[2],
  );
  const rise: number = chord - UNDER[own] * Math.PI / 180;
  const [sin, cos]: [number, number] = [
    AutoMovieGeometryMath.sin(rise),
    AutoMovieGeometryMath.cos(rise),
  ];
  const read = (
    [, up, forward]: AutoMovieVector3Tuple,
  ): AutoMovieVector2Tuple => {
    const [y, z]: [number, number] = [
      up - subnasale[1],
      forward - subnasale[2],
    ];
    return [y * sin + z * cos, z * sin - y * cos];
  };
  const place: IHumanNose["place"] = (left, ahead, out) =>
    [
      left,
      subnasale[1] + ahead * sin - out * cos,
      subnasale[2] + ahead * cos + out * sin,
    ];
  const tip: AutoMovieVector2Tuple = read(pronasale);
  const [long] = tip;
  const turned: number = nostrilAngle * Math.PI / 180;
  // The drop is fuller at the back. After rotation neither pair of
  // supports is necessarily symmetric about the intersection of its axes.
  // Each edge is straight between samples, so its extrema are at the ends.
  const reach = prepareHumanNostrilDrop(turned);
  const limits = (length: number, breadth: number, profile?: AutoMovieVector2Tuple[]) => {
    const least: [number, number] = [0, 0];
    const most: [number, number] = [0, 0];
    // The points of the drop at both ends of each way, forward and across.
    const ends: [low: AutoMovieVector2Tuple, high: AutoMovieVector2Tuple][] = [[[0, 0], [0, 0]], [[0, 0], [0, 0]]];
    for (const point of HUMAN_NOSTRIL_DROP) {
      const at: AutoMovieVector2Tuple = reach(point, length, breadth);
      profile?.push(at);
      for (const way of [0, 1] as const) {
        if (at[way] < least[way]) [least[way], ends[way]![0]] = [at[way], point];
        if (at[way] > most[way]) [most[way], ends[way]![1]] = [at[way], point];
      }
    }
    return { rear: least[0], front: most[0], inner: least[1], outer: most[1], ends };
  };
  const septum: number = width * COLUMELLA[own] / 2;
  const wing: number = width * (0.5 - BLADE[own]);
  const room: number = ROOM * long;
  // Each span subtracts two endpoints, each formed by two scaled axes
  // and one addition. Include the final subtraction from the wall span.
  const rounding = 8 * Number.EPSILON * Math.max(width, long);
  const model = limits(NOSTRIL.length[own], NOSTRIL.breadth[own]);
  let size: number = Math.min(
    width,
    room / (model.front - model.rear),
    (wing - septum) / (model.outer - model.inner),
  );
  // When just one axis was measured, keep it fixed. Each span is the
  // distance between two points of the drop, linear in the remaining
  // axis, until another point overtakes one of them. Between its two present
  // ends a span is never longer than the whole one, so the axis at which
  // these fit is never too short. It is the last one once the ends stay.
  if ((nostrilLength === undefined) !== (nostrilBreadth === undefined)) {
    const grown: AutoMovieVector2Tuple = [
      nostrilLength === undefined ? NOSTRIL.length[own] : 0, nostrilBreadth === undefined ? NOSTRIL.breadth[own] : 0,
    ];
    let fits: number = size;
    for (let turn: number = 0; turn < HUMAN_NOSTRIL_DROP.length; ++turn) {
      const { rear, front, inner, outer, ends } = limits(
        nostrilLength ?? NOSTRIL.length[own] * fits,
        nostrilBreadth ?? NOSTRIL.breadth[own] * fits,
      );
      const next: number = Math.min(...([[front - rear, room], [outer - inner, wing - septum]] as const).map(([span, free], way) => {
        const over: number = span - free - rounding;
        const [low, high] = ends[way]!;
        return over > 0 ? fits - over / (reach(high, ...grown)[way]! - reach(low, ...grown)[way]!) : fits;
      }));
      if (!(next > 0 && next < fits)) {
        // A measured axis that leaves the other one no room at all keeps the diameter of the population.
        if (next > 0) size = fits;
        break;
      }
      fits = next;
    }
  }
  const [length, breadth]: [number, number] = [
    nostrilLength ?? NOSTRIL.length[own] * size,
    nostrilBreadth ?? NOSTRIL.breadth[own] * size,
  ];
  const profile: AutoMovieVector2Tuple[] = [];
  const { rear, front: foremost, inner, outer } = limits(length, breadth, profile);
  // Preserve the axes even when the measured drop cannot fit. The two
  // supports are independent of translation within the nasal base.
  if (outer - inner > wing - septum + rounding || foremost - rear > room + rounding)
    notes?.push({
      node: "nostril",
      contract: "the rotated nostril fits between the septum, wing, sill and tip",
      detail: `The ${length} by ${breadth} mm opening at ${nostrilAngle} degrees spans ${outer - inner} by ${foremost - rear} mm across and forward. The walls leave ${wing - septum} by ${room} mm.`,
    });
  const sill: number = SILL * long;
  const middle: number = Math.max(
    sill - rear,
    Math.min(NOSTRIL.ahead * long, sill + room - foremost),
  );
  // A measured drop can consume part of the estimated wall on
  // each side. Divide the remaining tissue in their original ratio.
  // Equal losses would erase the thinner septal wall first and join
  // the two passages despite there being room for both.
  const tissue: number = width / 2 - (outer - inner);
  const walls: number = septum + width / 2 - wing;
  // At zero tissue the two constraints meet. Split any unavoidable
  // overrun evenly instead of jumping back to the nominal wall offsets.
  const left: number = tissue <= 0
    ? tissue / 2 - inner
    : tissue < walls
      ? septum * tissue / walls - inner
      : (septum + wing - inner - outer) / 2;
  if (tissue <= 0)
    notes?.push({
      node: "nostril",
      contract: "each passage leaves a positive medial and lateral wall",
      detail: `The measured drop leaves ${tissue} mm of tissue in a ${width / 2} mm half base. Retained the measured axes.`,
    });
  const fall: number = rise - OPENING * Math.PI / 180;
  const support = project?.(subnasale, sin, cos);
  const wall = noseRoot && noseWall && noseSide
    ? [noseRoot, noseWall, noseSide].map((point): AutoMovieVector2Tuple => [read(point)[1], point[0]])
    : undefined;
  return {
    septum,
    ...(wall && { wall }),
    half: width / 2, long, rim: BLADE[own] * width / 2, tip, root: read(sellion),
    alare: place(width / 2, HUMAN_ALARE.ahead * long, HUMAN_ALARE.out * long),
    slope: sin / cos, out: [0, -cos, sin], place,
    nostril: {
      profile, left, outer: left + outer, ahead: middle, length, breadth, turned,
      // An underside that lies as flat as the opening already carries it as it is.
      rear: middle + rear, tilt: Math.max(0, AutoMovieGeometryMath.sin(fall) / AutoMovieGeometryMath.cos(fall)),
    },
    skin: (left, out) => {
      const intersection = support?.(left, out);
      if (intersection !== undefined) return intersection;
      let ahead: number = 0;
      let previous: number = 0;
      let prior: number = 0;
      let best: number = 0;
      let least: number = Infinity;
      // The cheek need not be vertical. Read the actual slope along
      // the nose axis after the first projection onto the cheek.
      for (let round: number = 0; round <= ROUNDS; ++round) {
        const [, up, forward]: AutoMovieVector3Tuple = place(left, ahead, out);
        const gap: number = front(left, up) - forward;
        if (Math.abs(gap) < least) {
          least = Math.abs(gap);
          best = ahead;
        }
        if (least <= tolerance) return best;
        if (round === ROUNDS || (round && prior === gap)) break;
        const step: number = round ? gap * (previous - ahead) / (gap - prior) : gap / cos;
        previous = ahead;
        prior = gap;
        ahead += step;
      }
      notes?.push({
        node: "nose", contract: "the nasal wall meets the cheek",
        detail: `The nearest support at (${left}, ${out}) mm misses the face by ${least} mm (tolerance ${tolerance} mm).`,
      });
      return best;
    },
  };
}
/** The rear end of the opening stays this share of that way before the subnasale, where the upper lip begins. */
const SILL: number = 0.05;
/**
 * An opening that the person does not state is at most so long from end to end, a share of that way, so that a broad and flat nose keeps
 * the wall between the nostril and the front of its tip. A stated one stays as stated.
 *
 * Derived: from the sill on, the columella and the lobule before it stand as 1.5 to 1 on a nose seen from below, so the opening ends at 0.6 of the way.
 *
 * @reference PMID 12560683, the basal view of the nose
 */
const ROOM: number = 0.55;
/**
 * Degrees by which the opening rises forward. The angle of the lip is read to the columella, and the opening beside it lies flatter, or
 * one would look into it from the front. ESTIMATE: 12 degrees lies within the published 1 to 19 degrees range of nostril-axis surveys
 * and within the Arnett underside spread for both sexes while limiting anterior nostril exposure.
 */
const OPENING: number = 12;
/** Corrections along the underside to locate the skin of the face. */
const ROUNDS: number = 5;

/** A step in millimetres that nobody sees ends them. */
const SEEN: number = 1e-3;
