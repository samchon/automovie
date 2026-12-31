import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanBitragionBreadth } from "../../head/head-landmarks/humanBitragionBreadth";
import type { IHumanNeck } from "../limb/IHumanNeck";
import type { IHumanChinFloor } from "./IHumanChinFloor";
import type { IHumanHead } from "./IHumanHead";
import { besideHumanNeck } from "./besideHumanNeck";
import { floorHumanChin } from "./floorHumanChin";
import { keepHumanRange } from "./keepHumanRange";

type ISites = Omit<IHumanHead["landmarks"], "pronasale" | "alare">;

/**
 * Search the neck from its root to the atlas, to a ten thousandth of a neck station. A station is some 50 to 100 mm long, so that is a
 * hundredth of a millimetre, a tenth of what is seen of the skin (`HUMAN_SKIN_ACCURACY`).
 */
const THROAT: readonly [number, number] = [0, 2];
const SECTION: number = 1e-4;

/** Place of the face beside the midline: its height over the subnasale as a share of the way to the eye, and its depth behind it as a share of the way back to the tragion, women then men. */
interface IBeside {
  readonly rise: number;
  readonly back: readonly [women: number, men: number];
}
/**
 * Depths of the skin beside the midline: the points of a profile analysis on 26 white women and 20 white men (Arnett et al. 1999,
 * Am J Orthod Dentofacial Orthop 116:239-253), turned back by the 3.5 degrees by which its heads are held higher: over the edge of the
 * orbit 17.0 and 20.5 mm, under the pupil 13.8 and 17.1, the cheekbone 19.5 and 24.1, the base of the wing 12.8 and 15.0. The way back
 * to the tragion is 98.3 and 104.6 (Gordon et al. 1989, NATICK/TR-89/044). That survey has the edge of the orbit 19.6 and 22.7 deep,
 * and beside the cheek of the other one the skin would step there by 5.6 mm.
 *
 * ESTIMATE: the analysis prints no heights. The edge of the orbit is the lowest point of the socket on the Frankfort plane. The
 * cheekbone lies 20 to 25 mm under the outer corner of the eye by its own description, the point under the pupil halfway between the
 * orbit and the wing. The base of the wing is the hollow between the wing and the cheek,
 * and that is deepest at its upper end, where the groove over the wing of `drawHumanNose` runs into it, 12 mm over the subnasale.
 */
const BESIDE: Readonly<Record<"orbitale" | "cheekbone" | "alarBase", IBeside>> = {
  orbitale: { rise: 0.708, back: [0.173, 0.196] },
  cheekbone: { rise: 0.46, back: [0.198, 0.23] },
  alarBase: { rise: 0.3, back: [0.13, 0.143] },
};
/** Arnett's subpupil marker is halfway down from the orbital rim to the alar base. */
const SUBPUPIL: IBeside = {
  rise: (BESIDE.orbitale.rise + BESIDE.alarBase.rise) / 2,
  back: [0.14, 0.163],
};
/**
 * How far the skin stands out halfway between two held places of the cheek, as a share of the way between them.
 *
 * ESTIMATE: no survey prints a depth there. Over the teeth the soft parts are thicker than over the bones at both ends, so the skin is
 * never hollow, and the bone behind them lies farther in than those ends. A share of 0.08 is a round of 113 mm over the 72 mm from the
 * cheekbone to the border of the jaw. A fuller one stands out as a roll over that border.
 */
const FULL: number = 0.068;
/**
 * The lower lid leaves the eyeball this far under the pupil and this far ahead of the middle of the globe, in millimetres.
 * ESTIMATE: the margin of the lid lies 5 to 6 mm under the pupil, on a globe of 12 mm and one more of tear film and lid.
 */
const LID: { readonly under: number; readonly ahead: number } = { under: 5.8, ahead: 11.6 };
/** The skin under the pupil leaves the mean depths of the survey by no more than their spread, 2 to 2.7 mm there, less what the drawn skin may miss them by. */
const SPREAD: number = 1.8;
/**
 * The same between the corner of the mouth and the border beside the chin, and the share of that way at which the skin is held, as high as
 * the fold over the chin. ESTIMATE: a tenth of the fold's depth is left there, and over the bone the skin runs straight else.
 */
const FOLD: readonly [full: number, share: number] = [-0.015, 0.36];
/** The same between the corner of the mouth and the border of the jaw, women then men. ESTIMATE: the muscle that pulls the corner down lies over the bone there, keeping the lower cheek continuous without a hollow or ledge beside it. */
const JOWL: readonly [women: number, men: number] = [0.11, 0.125];
/**
 * The same between the base of the wing and the corner of the mouth, and between the middle of that way and the hind teeth, with the share
 * of the second way at which the skin is held. ESTIMATE: the ring muscle of the mouth and the fat of the cheek fill the fold beside the
 * nose, so that it has run out halfway down. A place held in the fold itself would keep it. Fuller, the places stand out of the line from
 * the wing to the cheek as an oblique ridge with a plane beside it.
 */
const LIP: number = 0.075;
const PAST: readonly [full: number, share: number] = [0.05, 0.25];
/** The same between the base of the wing and the hind teeth, and the share of that way at which the skin is held. The fat of the cheek fills the fold there. ESTIMATE: a millimetre and a half. Fuller, it stands before the lip as the outer bank of an oblique line, and thinner it leaves a furrow under the eye. */
const CHEEK: readonly [full: number, share: number] = [0.085, 0.3];
/**
 * Share of the way from the cheekbone to the border of the jaw at which the skin over the ramus is held. The chewing muscle lies under it
 * down to the border, so it keeps its round there and does not go in before the border stands out again.
 */
const MASSETER: number = 0.65;
/**
 * How far the skin stands out over the chewing muscle, as `FULL` says it for the cheek. ESTIMATE: the muscle lies there over the bone, two
 * millimetres thicker than the cheek before it. No fuller than that, the side of the face goes in under the cheekbone and out again.
 */
const CHEWING: number = 0.15;
/** The border of the jaw ends before the menton, this far behind the front of the chin as a share of the lower face: 2 mm of 63. */
const FRONT: number = 0.032;
/**
 * The wall of the nose meets the inner edge of the orbit this many times the way between the inner corners of the eyes aside, and this
 * share of the length of the head behind the sellion, women then men. The bone is 20.6 to 22.1 and 21.4 to 22.9 mm broad there and 10.7
 * to 11 and 11.5 to 12.3 high (own calculation from the skulls of Howells).
 *
 * ESTIMATE: the skin over the bridge is up to a millimetre thicker than that over the edge. That breadth is taken at the dacryon, just over
 * the inner corner of the eye, which itself lies a millimetre or two under the pupil. So it lies a quarter as high over the pupil as the
 * sellion, by 1.5 mm. As high as the sellion the roof of the orbit has no room under the brow and falls in as a pit.
 */
const ROOT: { readonly aside: number; readonly up: number; readonly back: readonly [women: number, men: number] } = {
  aside: 0.345,
  up: 0.25,
  back: [0.038, 0.042],
};
/**
 * At the lower end of the bone the wall of the nose meets the cheek this many times as far aside as the wing: the bony base is 0.7 to 0.8
 * of the width of the wings, and the skin lies a millimetre outside it.
 *
 * ESTIMATE: its foot lies two thirds of the way back from the sellion to the base of the wing, so the wall leans back by about 50
 * degrees. The bone falls back by 32 to 38 beside the ridge and gets steeper outwards.
 */
const SIDE: number = 0.88;
/** The base of the wing lies this many times as far aside as the wing. */
const WING: number = 1.12;
/** The corner of the mouth lies 16.0 and 18.1 mm behind the subnasale (Gordon et al. 1989), as a share of the way back to the tragion, women then men. */
const MOUTH: readonly [women: number, men: number] = [0.163, 0.173];
/**
 * How deep the floor of the philtrum lies in the arch of the upper lip, as a share of the width of the mouth: its columns stand 0.9 mm
 * over that floor and half a millimetre over the arch, which has fallen by 0.7 mm where they are.
 */
const PHILTRUM: number = 1.1 / 48.1;
/**
 * Depth of the fold over the chin behind the line from the border of the lower lip to the front of the chin, as a share of the height
 * of the face, women then men: 4.7 and 6.1 mm.
 *
 * ESTIMATE: between 5.5 and 6.8 mm of Circassian women and men, 5.9 of Pakistani adults and the 4 that orthodontists aim at.
 */
const SULCUS: readonly [women: number, men: number] = [0.04, 0.048];
/** Shares of the way from the angle of the jaw to the menton at which the border is held. */
const BORDER: readonly [side: number, back: number, middle: number, front: number] = [
  0.15, 0.3, 0.6, 0.85,
];
/**
 * Power by which the border runs in from the angle to the front of the chin, women then men. The tubercles of the bone lie 23.8 and
 * 32.2 mm apart, 0.27 and 0.33 of the breadth between the angles (Lin et al. 2026, PMC13840080).
 *
 * ESTIMATE: they lie nine tenths of the way to the front, and the skin follows them.
 */
const CHIN: readonly [women: number, men: number] = [0.57, 0.48];
/** Breadth between the outer ends of the brow (Gordon et al. 1989: 111.3 and 113.3 mm) over the resolved least breadth of the forehead (`HUMAN_HEAD_ANATOMY_FACE.minimumFrontalWidth`, Weinberg 2016: 105.5 and 111.4 mm), women then men. */
const ORBIT: readonly [women: number, men: number] = [111.3 / 105.5, 113.3 / 111.4];
/**
 * Height of the brow over the pupil as a share of that of the glabella, women then men.
 * Source: Gao et al. 2025 (table 2: female brow stands 1.4–2.6 mm higher than male over the pupil and outer canthus)
 * and PMC12459598 (male supraorbital ridge sits ~1.4 mm lower); PMID 19935315 (19.8 mm over pupil in young women).
 *
 * ESTIMATE: seen from above, the brow is half an ellipse through the glabella and both of its outer ends, as broad as the head at its
 * sides like the forehead over it. A parabola through the same three points lies a millimetre deeper over the pupil, and the forehead of a
 * woman would stand out over it.
 */
const BROW: readonly [women: number, men: number] = [0.84, 0.82];
/** The head is broader than the outer ends of the brow by this share at least. ESTIMATE: it is by a quarter on adults. */
const BESIDE_BROW: number = 1.05;
/**
 * The outer edge of the orbit lies this share of the length of the eye's opening past its outer corner, as deep as the middle of the
 * eyeball: a cornea stands 15 to 17 mm before that bone (Hertel), 12 before the middle, and the skin over the bone is 3 to 4 mm thick.
 */
const EDGE: number = 0.17;
/** The inner end of the brow against the pupil's way aside. ESTIMATE: it lies over the inner corner of the eye, no higher than over the pupil, for the crest of a brow does not rise towards the midline. */
const HEAD: number = 0.65;
/**
 * How far a tape from ear to ear may change the face: the depths beside the nose as a share of their usual ones, the power of the
 * jaw's border, and the share to which each is found, under a tenth of a millimetre.
 *
 * ESTIMATE: beyond these the cheek would stand before the lip or behind the teeth, and the chin would be a square or a point.
 */
const TAPE: { readonly cheek: readonly [number, number]; readonly chin: readonly [number, number]; readonly exact: number } = {
  cheek: [0.4, 1.6],
  chin: [0.3, 0.8],
  exact: 1e-3,
};
/** Millimetres by which a tape may miss its length at a limit and still be met there, as far as `TAPE.exact` finds it between the limits. */
const MET: number = 0.1;

/**
 * Places of the landmarks of one person's head by the person's own measures: the
 * midline by the law of the head's landmarks, the vault as the form has it, which is
 * laid by the head's length, breadth and height, and the widths by the measured breadths.
 *
 * All places count from the nasion, which stands as high over the eyes and as far
 * ahead of them as the person's own does.
 *
 * @param own Landmarks of the form in the person's girths.
 * @param eye Mean globe centre after reflecting the right onto the left, mm.
 * @param glabella Calibrated brow in the same frame as the vault.
 * @param joints Joints of the person's head by the same measures.
 * @param landmarks Landmarks of the person's midline in the frame of those joints.
 * @param neck Skin of the person's neck, in the frame of the eye.
 * @param notes Takes what the head does not reach.
 * @param mapped When the final skin will be fitted, report its limits instead of those of the provisional support polygon.
 * @returns The landmarks, the height of the line between the lips, the tip of the nose, and the notch over the tragus.
 */
export function measureHumanHead(
  own: Pick<ISites, "vertex" | "opisthocranion" | "eurion">, eye: AutoMovieVector3Tuple, glabella: AutoMovieVector3Tuple,
  joints: IHumanSkeletonLaw.IHead, landmarks: IHumanHeadLandmarks,
  neck: IHumanNeck,
  measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity, notes: IAutoMovieConstructionDiagnostic[],
  mapped: boolean = false,
  precision: number = 1,
): {
  readonly goals: Partial<ISites>; readonly stomion: number; readonly pronasale: AutoMovieVector3Tuple; readonly tragion: AutoMovieVector3Tuple;
  /** Angle of the mandible. The overlying skin may be wider. */
  readonly gonion: AutoMovieVector3Tuple;
  /** Side of a neck that covers the angle, up to the mandibular border. */
  readonly covering?: (up: number, ahead: number) => number;
  readonly throat: number;
  /** Refit a measured arc on the mapped skin once the skull and jaw are in place. */
  readonly fit?: (trace: (sites: Partial<ISites>) => readonly AutoMovieVector3Tuple[]) => Partial<ISites>;
} {
  const tolerance = MET * precision;
  const exact = TAPE.exact * precision;
  const height: number = glabella[1] + landmarks.nasion[1] - landmarks.glabella[1];
  const ahead: number = glabella[2] + landmarks.nasion[0] - landmarks.glabella[0];
  const put = (
    [forward, up]: readonly [number, number],
  ): AutoMovieVector3Tuple =>
    [
      0,
      height + up - landmarks.nasion[1],
      ahead + forward - landmarks.nasion[0],
    ];
  const sellion: AutoMovieVector3Tuple = put(landmarks.sellion);
  const subnasale: AutoMovieVector3Tuple = put(landmarks.subnasale);
  const { menton, way, shortest }: IHumanChinFloor = floorHumanChin(
    put([joints.eyes.left.centre[0], joints.eyes.left.centre[1]]),
    measures,
    head,
    joints,
    landmarks,
  );
  const pronasale: AutoMovieVector3Tuple = put(landmarks.pronasale);
  const stomionPoint: AutoMovieVector3Tuple = put(landmarks.stomion);
  const labraleSuperius: AutoMovieVector3Tuple = put(landmarks.labraleSuperius);
  const labraleInferius: AutoMovieVector3Tuple = put(landmarks.labraleInferius);
  const pogonion: AutoMovieVector3Tuple = put(landmarks.pogonion);
  // The fold over the chin lies 48 % down the line from the border of the lower lip to the front of the chin, square behind it.
  const slDz: number = pogonion[2] - labraleInferius[2];
  const slDy: number = pogonion[1] - labraleInferius[1];
  const slLen: number = AutoMovieGeometryMath.hypot(slDz, slDy);
  // ESTIMATE: on a short or receding chin leave at least half the
  // shorter vertical run on either side of the fold. Its normal shift
  // moves the height by depth * |slDz| / slLen. Limit the depth to
  // half the shorter run itself so the same bound holds at any tilt.
  const slDepth: number = Math.min(
    SULCUS[measures.sex === "female" ? 0 : 1] * head.faceHeight,
    0.24 * Math.abs(slDy),
  );
  const normal: number = slLen === 0 ? 0 : slDepth / slLen;
  const sublabiale: AutoMovieVector3Tuple = [
    0,
    labraleInferius[1] + 0.48 * slDy - normal * slDz,
    labraleInferius[2] + 0.48 * slDz + normal * slDy,
  ];
  const [, up, forward] = put(landmarks.tragion);
  // The throat is straight in the frame of a section. The sections
  // themselves lean, so intersect the drawn neck in the median plane.
  const offsetOf = (point: AutoMovieVector3Tuple): number => {
    const [, y, z] = AutoMovieGeometrySolidVector.sub(point, menton);
    return z * way[1] - y * way[2];
  };
  const lowPoint: AutoMovieVector3Tuple = neck.at(THROAT[0], 90);
  const low: number = offsetOf(lowPoint);
  const highPoint: AutoMovieVector3Tuple = neck.at(THROAT[1], 90);
  const high: number = offsetOf(highPoint);
  let lastPlace: number = low >= 0 ? THROAT[0] : THROAT[1];
  let lastPoint: AutoMovieVector3Tuple = low >= 0 ? lowPoint : highPoint;
  const throat: number = low >= 0
    ? THROAT[0]
    : high <= 0
      ? THROAT[1]
      : AutoMovieGeometryMath.bracketedRoot((place) => {
          if (place === THROAT[0]) return low;
          if (place === THROAT[1]) return high;
          lastPlace = place;
          lastPoint = neck.at(place, 90);
          return offsetOf(lastPoint);
        }, ...THROAT, SECTION * precision);
  if (low > 0 || high < 0) notes.push({
    node: "head", contract: "a throat meeting the floor under the chin",
    detail: `The floor misses the neck at its ends by ${low} and ${high} mm. The nearer end was projected onto the floor.`,
  });
  const throatPoint: AutoMovieVector3Tuple = lastPlace === throat
    ? lastPoint
    : neck.at(throat, 90);
  const meet: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(throatPoint, menton), way);
  const floor: number = Math.max(meet, shortest);
  if (meet < shortest) notes.push({
    node: "head", contract: "a chin before the throat",
    detail: `The front of the neck meets the floor under the chin ${meet.toFixed(1)} mm behind the menton. The head is drawn with ${shortest.toFixed(1)} mm.`,
  });
  const cervical: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(menton, AutoMovieGeometrySolidVector.scale(way, floor));
  // The angle of the jaw lies before the first vertebra, also under a long vault or much fat, so that the throat has its room.
  const atlasAhead: number = ahead + Math.max(joints.atlas[0], joints.skull[0]) -
    landmarks.nasion[0];
  const [, angle, corner] = put(landmarks.gonion);
  const gonion: AutoMovieVector3Tuple = [
    head.mandibularWidth / 2,
    // It lies above the menton by a fifth of the lower face at least.
    Math.max(menton[1] + 0.22 * (subnasale[1] - menton[1]), angle),
    Math.max(atlasAhead + 0.005 * head.length, corner),
  ];
  const sex: 0 | 1 = measures.sex === "female" ? 0 : 1;
  const { face: { nose, mouth, intercanthalWidth, eyePair } } = head;
  // A single reflected skull has one station per pair. Use the least-squares
  // fit to both sides, keeping each lid and globe on its own eye.
  const fissure: number = (eyePair.left.palpebralFissureLength +
    eyePair.right.palpebralFissureLength) /
    2;
  const [pupil, eyeLevel, orbit] = eye;
  const tragion: AutoMovieVector3Tuple = [
    humanBitragionBreadth(measures.sex, head) / 2,
    up,
    forward,
  ];
  /** A place of the face beside the midline, by its shares of the ways from the subnasale up to the eye and back to the tragion. */
  // A trial interpolates each of these points on a line parallel
  // to the depth axis. Prepare the height and run once, preserving
  // the order of both multiplications at every trial. Clamping and
  // contact on the resulting section still use its actual points.
  const origin = subnasale[2];
  const run = origin - forward;
  const line = (left: number, { rise, back }: IBeside) => {
    const up = subnasale[1] + rise * (eyeLevel - subnasale[1]);
    const share = back[sex];
    return (flat: number): AutoMovieVector3Tuple => [left, up, origin - flat * share * run];
  };
  // Each coordinate is a separate observation. A tape may move only
  // the unmeasured depths when the fitted cheek is resliced.
  const cheekAside: number = intercanthalWidth / 2 + fissure;
  const cheekUp: number = subnasale[1] + (head.cheekHeight ??
    BESIDE.cheekbone.rise * (eyeLevel - subnasale[1]));
  const cheekbone = (flat: number): AutoMovieVector3Tuple => [
    cheekAside,
    cheekUp,
    head.cheekProminence === undefined
      ? origin - flat * BESIDE.cheekbone.back[sex] * run
      : forward + head.cheekProminence,
  ];
  const subpupilLine = line(pupil, SUBPUPIL);
  const orbitLine = line(pupil, BESIDE.orbitale);
  /**
   * The skin halfway from the cheekbone to the zygion. That is the broadest place of the face, so the skin runs straight ahead there. One
   * circle does that and passes through both. Not held, the skin follows the straight way between them, and the cheek ends in a corner.
   */
  const malar = (bone: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const [aside, back]: [number, number] = [Math.max(0, zygion[0] - bone[0]), bone[2] - zygion[2]];
    const long: number = AutoMovieGeometryMath.hypot(aside, back);
    const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(bone, zygion), 0.5);
    // The rise of a circle over its chord is half the chord times the tangent of half the angle between them.
    return aside === 0 || back <= 0 ? middle : AutoMovieGeometrySolidVector.add(middle, AutoMovieGeometrySolidVector.scale([back, 0, aside], (long - back) / (2 * aside)));
  };
  // Both lateral positions are fixed across cheek tape trials.
  const width = nose.width;
  const alarBase = line(WING * width / 2, BESIDE.alarBase);
  /**
   * A place under the pupil. Its survey prints means of single points, whose line bends by 21 degrees at the edge of the orbit. The skin
   * takes the least bent way inside their spread, which is the straight one from the margin of the lower lid to the depth of the wing.
   */
  const underPupil = (
    [left, y, z]: AutoMovieVector3Tuple, wing: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const [, low, foot] = wing;
    const share: number = (y - low) / (eyeLevel - LID.under - low);
    const straight: number = foot + share * (orbit + LID.ahead - foot);
    return [left, y, AutoMovieGeometryMath.clamp(straight, z - SPREAD, z + SPREAD)];
  };
  /**
   * The border runs straight from the angle to the height of the menton when it is seen from the side. The menton is the lowest place
   * under the chin, and the border goes on to the front of it. Seen from below it is a parabola where its power is a half. The smaller
   * the power, the broader the chin.
   */
  const end: number = pogonion[2] - FRONT * (subnasale[1] - menton[1]);
  // Each mandibular level cuts the same neck. Reuse the two end
  // rings, including the median already read for the throat. Interior
  // probes depend on the height and are not retained.
  const baseRing = new Map<number, AutoMovieVector3Tuple>([[90, lowPoint]]);
  const topRing = new Map<number, AutoMovieVector3Tuple>([[90, highPoint]]);
  const sectionsOf: IHumanNeck = {
    at(place, direction) {
      if (place !== THROAT[0] && place !== THROAT[1]) return neck.at(place, direction);
      const ring = place === THROAT[0] ? baseRing : topRing;
      const found = ring.get(direction);
      if (found) return found;
      const point = neck.at(place, direction);
      ring.set(direction, point);
      return point;
    },
  };
  const under = [0, ...BORDER].map((share) => {
    const [y, z]: [number, number] = [gonion[1] + share * (menton[1] - gonion[1]), gonion[2] + share * (end - gonion[2])];
    // Where the neck is broader than the jaw, its skin passes over the border and up to the ear.
    const side = besideHumanNeck(sectionsOf, y, precision);
    return { share, y, z, side, neck: side(z) };
  });
  // A buried angle still sets the breadth of the mandible. Its skin
  // follows the neck from the throat to the border. Reuse the level
  // outlines taken for that border, adding only the throat section.
  const covering = () => {
    const top = under[0]!;
    const last = under[under.length - 1]!;
    const sections = under.map(({ y, side }) => ({ y, side }));
    if (last.y > cervical[1])
      sections.push({ y: cervical[1], side: besideHumanNeck(sectionsOf, cervical[1], precision) });
    return (up: number, ahead: number): number => {
      const limit = top.side(ahead);
      if (limit <= 0) return 0;
      for (let i = 1; i < sections.length; ++i) {
        const lower = sections[i]!;
        if (up < lower.y) continue;
        const upper = sections[i - 1]!;
        if (upper.y <= lower.y) return limit;
        const t = (upper.y - up) / (upper.y - lower.y);
        const high = i === 1 ? limit : upper.side(ahead);
        return Math.min(limit, high + t * (lower.side(ahead) - high));
      }
      // Continue the last section only where the cover fades into
      // the neck below the throat. The floor still needs full support
      // at the level of the measured cervical point.
      return Math.min(limit, sections[sections.length - 1]!.side(ahead));
    };
  };
  const border = (i: number, power: number): AutoMovieVector3Tuple => {
    const { share, y, z, neck: least } = under[i]!;
    return [
      Math.max(least, gonion[0] * AutoMovieGeometryMath.pow(1 - share, power)),
      y,
      z,
    ];
  };
  /** The skin between two places of the cheek, level out from the middle between both ears. It is as full as stated halfway and runs out to both. */
  const between = (
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    full: number = FULL,
    share: number = 0.5,
    offsetMm?: number,
  ): AutoMovieVector3Tuple => {
    const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [1 - share, from],
      [share, to],
    ]);
    return AutoMovieGeometrySolidVector.add(
      middle,
      AutoMovieGeometrySolidVector.scale(
        AutoMovieGeometrySolidVector.unit([middle[0], 0, middle[2] - forward])!,
        offsetMm === undefined
          ? 4 * share * (1 - share) * full * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(to, from))
          : 4 * share * (1 - share) * offsetMm,
      ),
    );
  };
  // A tape from ear to ear says how full the skin is under it. It is stretched, and beside its places the face is flat.
  const taped = (
    name: "bitragionMentonArc" | "bitragionSubnasaleArc", usual: number, [least, most]: readonly [number, number], line: (
      part: number,
    ) => readonly AutoMovieVector3Tuple[],
    report: boolean = true,
  ): number => {
    const arc: number | undefined = head[name];
    if (arc === undefined) return usual;
    const longer = (part: number): number =>
      line(part).reduce(
        ({ last, sum }, next) => ({
          last: next,
          sum: sum + 2 * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(next, last)),
        }),
        { last: tragion, sum: -arc },
      ).sum;
    const first: number = longer(least);
    if (Math.abs(first) <= tolerance) return least;
    const last: number = longer(most);
    if (Math.abs(last) <= tolerance) return most;
    if ((first < 0) !== (last < 0)) {
      // The solver stops in profile coordinates. Keep the tape reading
      // with its fitted map so the physical residual needs no second fit.
      let at = most;
      let miss = last;
      const chosen = AutoMovieGeometryMath.bracketedRoot((part) => {
        if (part === least) return first;
        if (part === most) return last;
        at = part;
        miss = longer(part);
        return miss;
      }, least, most, exact);
      if (chosen !== at) miss = chosen === least ? first : longer(chosen);
      if (report && Math.abs(miss) > tolerance)
        notes.push({
          node: "head", contract: name,
          detail: `The fitted tape misses the requested ${arc} mm by ${miss} mm (tolerance ${tolerance} mm).`,
        });
      return chosen;
    }
    const start: boolean = Math.abs(first) <= Math.abs(last);
    if (report) notes.push({
      node: "head",
      contract: name,
      detail: `The two limits miss the requested ${arc} mm by ${first} and ${last} mm. Kept the closer limit.`,
    });
    return start ? least : most;
  };
  const [, zygionUp, zygionAhead] = put(landmarks.zygion);
  const zygion: AutoMovieVector3Tuple = [
    head.faceWidth / 2,
    zygionUp,
    zygionAhead,
  ];
  /** A place beside the forehead, as far aside as this many times half its least breadth. */
  const brow = (
    wide: number,
    point: readonly [number, number],
  ): AutoMovieVector3Tuple => {
    const [, y, z]: AutoMovieVector3Tuple = put(point);
    return [wide * head.minimumFrontalWidth / 2, y, z];
  };
  const zygofrontale: AutoMovieVector3Tuple = brow(
    ORBIT[sex],
    landmarks.zygofrontale,
  );
  /** The ridge of the brow, as many times as far aside as the pupil, at a share of the way up from there to the glabella. */
  const half: number = Math.max(own.eurion[0], zygofrontale[0] * BESIDE_BROW);
  /** Share of the depth of half an ellipse over the breadth of the head that it has fallen back so far aside. */
  const fallen = (left: number): number => 1 - Math.sqrt(1 - left * left / (half * half));
  // The medial end and the point over the pupil lie on one level
  // supraorbital ridge. The separate superciliary landmark sits above
  // the same pupil. Giving the medial end a second height would tilt the
  // underlying support of the brow across the inner eye. Use the same
  // share of this person's glabella height at both anatomical landmarks.
  const ridge = (aside: number, share: number): AutoMovieVector3Tuple =>
    [
      aside * pupil,
      eyeLevel + share * (glabella[1] - eyeLevel),
      // A measured ridge follows the same quadratic fall from
      // glabella as the flank between glabella and the inner brow.
      glabella[2] + (head.browProjection === undefined
        ? fallen(aside * pupil) / fallen(zygofrontale[0]) * (zygofrontale[2] - glabella[2])
        : aside * aside * head.browProjection),
    ];
  const power: number = taped(
    "bitragionMentonArc",
    CHIN[sex],
    TAPE.chin,
    (part) => [border(3, part), border(4, part), menton],
  );
  const mouthSide: AutoMovieVector3Tuple = [
    mouth.width / 2,
    stomionPoint[1],
    subnasale[2] - MOUTH[sex] * (subnasale[2] - forward),
  ];
  /**
   * Halfway aside to it the upper lip lies on the arch of the teeth, a parabola seen from below. The groove of the philtrum is sunk into
   * its top. ESTIMATE: the skin follows the teeth at one depth.
   */
  const archTop = (y: number): number => subnasale[2] + PHILTRUM * mouth.width +
    (labraleSuperius[2] - subnasale[2]) * (y - subnasale[1]) / (labraleSuperius[1] - subnasale[1]);
  const lipFront = (
    [left, y, z]: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const top: number = archTop(y);
    return [left / 2, y, top + (z - top) / 4];
  };
  /**
   * The same place beside the lip at the depth that bends the skin least. Two lines cross there: down from the base of the wing to the
   * corner of the mouth, and aside from the arch of the teeth to the cheek. Held on the first line alone, the second one is steep over
   * the teeth and flat on the cheek, and the corner between both runs as an oblique line from the nose to the mouth.
   *
   * The bend of a line at a place is the change of its slope over half the way between its ends. The sum of the squares of both, each
   * over that way, is least where a linear equation says.
   */
  const bendLeast = (
    [left, y, z]: AutoMovieVector3Tuple, [top, bottom]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], aside: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const way = (a: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(a[0] - left, a[1] - y);
    const [up, down, out]: [number, number, number] = [way(top), way(bottom), way(aside)];
    // Halfway to the midline the arch has fallen by a quarter of the depth, so that end moves with the place.
    const inner: number = left / 2;
    const arch: number = archTop(y);
    const lines: readonly (readonly [slope: number, rest: number, long: number])[] = [
      [-1 / up - 1 / down, top[2] / up + bottom[2] / down, up + down],
      [-1 / out - 0.75 / inner, aside[2] / out + 0.75 * arch / inner, out + inner],
    ];
    const [over, under]: [number, number] = lines.reduce<[number, number]>(
      ([a, b], [slope, rest, long]) => [a - slope * rest / long, b + slope * slope / long], [0, 0],
    );
    // The least bent skin never lies deeper than the full one over the teeth.
    return [left, y, Math.max(z, over / under)];
  };
  const [jaw, jawSide, jawBack, jawMiddle, jawFront] = [
    border(0, power),
    border(1, power),
    border(2, power),
    border(3, power),
    border(4, power),
  ] as const;
  const softCheek = (bone: AutoMovieVector3Tuple, share: number = 0.5): AutoMovieVector3Tuple =>
    between(bone, jawMiddle, FULL, share, head.cheekFullness);
  /** How high a place lies over the plane through the subnasale and both ears, in which the tape under the nose lies. */
  const over = ([, y, z]: AutoMovieVector3Tuple): number => y -
    subnasale[1] -
    (up -
    subnasale[1]) * (subnasale[2] -
    z) / (subnasale[2] -
    forward);
  // That tape is stretched over the hollow beside the wing and lies on the cheek where it passes under the cheekbone.
  // The zygions constrain breadth. A subnasale arc constrains the
  // projection of the tissue between them only under this contact
  // assumption. It gives no separate malar depth or jaw width. Without
  // the arc, keep the profile estimate at the held points. The section
  // between them is still a template, even with local reliefs removed.
  let contact: readonly [number, number] | undefined;
  const fitCheek = (): number => {
    if (head.bitragionSubnasaleArc === undefined) return 1;
    // The measured malar line may miss the tape altogether. Fit the
    // actual skin across the full remaining range of under-eye and wing
    // depths without assuming contact on that particular segment.
    if (mapped && (head.cheekHeight !== undefined ||
      head.cheekProminence !== undefined || head.cheekFullness !== undefined)) {
      contact = TAPE.cheek;
      return 1;
    }
    // A contact is possible only with the malar point above the tape
    // and the buccal point below it. Each has a fixed height. Both move
    // back monotonically: the midpoint follows half the displacement,
    // its outward unit vector also turns back and FULL is below a half.
    // A limit inside the room keeps even a limiting contact on the segment.
    const above = keepHumanRange((part) => over(cheekbone(part)), TAPE.cheek, exact);
    contact = above && keepHumanRange((part) => -over(softCheek(cheekbone(part))), above, exact);
    if (!contact) {
      notes.push({
        node: "head", contract: "bitragionSubnasaleArc",
        detail: "The ear-to-subnasale plane misses the cheek segment throughout its range. Kept the estimated profile.",
      });
      return 1;
    }
    return taped("bitragionSubnasaleArc", 1, contact, (part) => {
      const bone = cheekbone(part);
      const soft = softCheek(bone);
      const high = over(bone);
      const low = over(soft);
      const share = high === low ? 0 : high / (high - low);
      return [
        [zygion[0], zygion[1] - over(zygion), zygion[2]],
        AutoMovieGeometrySolidVector.combine([[1 - share, bone], [share, soft]]),
        subnasale,
      ];
    }, !mapped);
  };
  const initial = fitCheek();
  // The inner edge of the orbit runs straight down into the cheek.
  const noseRoot: AutoMovieVector3Tuple = [
    ROOT.aside * intercanthalWidth,
    eyeLevel + ROOT.up * (sellion[1] - eyeLevel),
    sellion[2] - ROOT.back[sex] * head.length,
  ];
  const chinSide: AutoMovieVector3Tuple = between(mouthSide, jawFront, ...FOLD);
  if (head.chinWidth !== undefined) chinSide[0] = head.chinWidth / 2;
  const fixed: Partial<ISites> = {
    // The form's vault already has the length, the breadth and the height of the person's head.
    vertex: own.vertex, opisthocranion: own.opisthocranion, eurion: own.eurion,
    glabella, nasion: [0, height, ahead], sellion, subnasale,
    noseRoot,
    labraleSuperius, stomion: stomionPoint, labraleInferius, sublabiale,
    pogonion, menton, cervical,
    zygion,
    frontotemporale: brow(1, landmarks.frontotemporale), zygofrontale, supraorbitale: ridge(1, BROW[sex]), superciliare: ridge(1, 1), browHead: ridge(HEAD, BROW[sex]),
    orbitSide: [intercanthalWidth / 2 + (1 + EDGE) * fissure, eyeLevel, orbit],
    orbitale: underPupil(orbitLine(1), alarBase(1)), jowl: between(mouthSide, jawMiddle, JOWL[sex]),
    // Under the lower lip the skin is as round from side to side as over the teeth, so the fold keeps its depth beside the midline.
    chinSide, chinFold: between(sublabiale, chinSide, FULL, 0.45),
    mouthSide, jawFront, jawMiddle, jawBack, jawSide, gonion: jaw,
  };
  const profile = (flat: number): Partial<ISites> => {
    const bone = cheekbone(flat);
    const wing = alarBase(flat);
    const buccal = softCheek(bone);
    const noseSide: AutoMovieVector3Tuple = [
      (head.bridgeBreadth ?? SIDE * width) / 2,
      (sellion[1] + pronasale[1]) / 2,
      sellion[2] / 3 + 2 * wing[2] / 3,
    ];
    // Hold the dental arch at the same height and lateral endpoint
    // as the soft cheek. The hollow under the wing ends above it.
    const full = between(between(wing, mouthSide, LIP), buccal, ...PAST);
    // The cheek beside it at its own height, on the line that holds the buccal place too.
    const level = softCheek(bone, AutoMovieGeometryMath.clamp((bone[1] - full[1]) / (bone[1] - jawMiddle[1]), 0, 1));
    const side = bendLeast(full, [wing, mouthSide], level);
    const subpupil = underPupil(subpupilLine(flat), wing);
    const cheekFront = between(wing, buccal, ...CHEEK);
    // The base of the wing is a hollow of its own, so the skin beside it runs straight on to the cheek. Not held, the hollow of the form
    // under the inner corner of the eye goes on down there as a furrow.
    const beside: number = (wing[1] - cheekFront[1]) / (subpupil[1] - cheekFront[1]);
    const alarSide: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[0.5, wing], [0.5 * beside, subpupil], [0.5 * (1 - beside), cheekFront]]);
    return {
      noseSide, noseWall: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(noseRoot, noseSide), 0.5),
      subpupil, cheekbone: bone, malar: malar(bone), alarBase: wing, alarSide,
      lipSide: side, lipFront: lipFront(side),
      cheekFront,
      buccal, masseter: between(bone, jawBack, CHEWING, MASSETER),
    };
  };
  const range = contact;
  return {
    stomion: stomionPoint[1], pronasale, tragion, throat, gonion,
    ...(under[0]!.neck > gonion[0] && { covering: covering() }),
    goals: { ...fixed, ...profile(initial) },
    ...(range && {
      fit: (trace: (sites: Partial<ISites>) => readonly AutoMovieVector3Tuple[]): Partial<ISites> => {
        // An unbracketed tape can select its first limit. Illinois
        // otherwise returns the last probe, including an exact end.
        let first!: Partial<ISites>;
        let last!: Partial<ISites>;
        const chosen: number = taped("bitragionSubnasaleArc", 1, range, (part) => {
          last = profile(part);
          if (part === range[0]) first = last;
          return trace(last);
        });
        return chosen === range[0] ? first : last;
      },
    }),
  };
}
