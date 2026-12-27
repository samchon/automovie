import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanPosture,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import type { IHumanHandMeasures } from "../../body-anatomy/IHumanHandMeasures";
import type { IHumanPosture } from "../../body-anatomy/posture/IHumanPosture";
import { turnHumanDigitTowardPalm } from "../../digit/turnHumanDigitTowardPalm";
import { HAND_DIGIT_JOINTS } from "../../hand-anthropometry/HAND_DIGIT_JOINTS";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import type { IHumanHandBones } from "../IHumanHandBones";
import type { IHumanHandFrame } from "../IHumanHandFrame";
import { humanHandJointsToward } from "../hand-joints/humanHandJointsToward";
import { HUMAN_HAND_KNUCKLES } from "../hand-proportions/HUMAN_HAND_KNUCKLES";
import { HUMAN_HAND_PROPORTIONS } from "../hand-proportions/HUMAN_HAND_PROPORTIONS";
import { humanPalmLengthOf } from "../hand-proportions/humanPalmLengthOf";

/**
 * Place a hand without constructing or measuring a palm, digit or mesh.
 * Public lengths are measured in the straightened measuring pose; the drawn
 * posture turns the phalanges while keeping each segment's length.
 *
 * The palm sets where the fingers begin. Its crease is no joint, so the knuckles lie
 * past the wrist as they do in the average hand, by the share that the palm has of the
 * average one for this length. The middle finger takes what the hand has left.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the arch of the knuckles and
 * the root of the thumb
 */
export function humanHandBonesOf(
  wrist: AutoMovieVector3Tuple,
  given: IHumanHandMeasures,
  sex: AutoMovieHumanSex,
  frame: IHumanHandFrame,
  posture: Pick<IHumanPosture, "fingers" | "thumb">,
): IHumanHandBones.IOutput {
  if (
    given.length <= given.palm ||
    given.palm <= HUMAN_ARM_BONES_STYLION_WRIST ||
    given.breadth <= 0 ||
    given.thumb <= 0
  )
    throw new Error(
      "A hand needs positive dimensions with hand length beyond its palm",
    );
  const { along, across }: IHumanHandFrame = frame;
  const terminal: number =
    given.length - HUMAN_ARM_BONES_STYLION_WRIST;
  const palm: number = (given.palm - HUMAN_ARM_BONES_STYLION_WRIST) /
    (humanPalmLengthOf(given.length, sex) - HUMAN_ARM_BONES_STYLION_WRIST);
  const reach: number = MET3[sex === "female" ? 0 : 1]! * terminal * palm;
  const external: number = (terminal - reach) / (1 + WEB[1]!);
  const third: number = THIRD[sex === "female" ? 0 : 1]! * reach;

  // The knuckles lie side by side as the middle joints of the fingers would, with one
  // gap between any two. ESTIMATE: the breadth of a finger goes with that of the hand.
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  const scale: number = given.breadth /
    HUMAN_MEASURE_TABLE[sex].handBreadth[0]!;
  const widths: number[] = HAND_DIGIT_JOINTS[k].slice(1)
    .map(([, middle]): number => scale * middle.breadth);
  const gap: number =
    (given.breadth -
      widths.reduce((total: number, width: number): number => total + width, 0)) /
      3;
  const centres: number[] = [];
  let edge: number = given.breadth / 2;
  for (const width of widths) {
    centres.push(edge - width / 2);
    edge -= width + gap;
  }
  function point(a: number, b: number, c: number = 0): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(
      wrist,
      AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(along, a),
        AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.scale(across, b),
          AutoMovieGeometrySolidVector.scale(frame.palmar, c),
        ),
      ),
    );
  }
  // The knuckles stand palmar of knuckle III along SOMA-X's arch.
  const mcps: AutoMovieVector3Tuple[] = centres.map(
    (b: number, index: number): AutoMovieVector3Tuple =>
      point(
        reach - third + METACARPALS[index + 1]! * third,
        b - centres[1]!,
        HUMAN_HAND_KNUCKLES.arch[index]! * reach,
      ),
  );
  const fingers: Record<
    IHumanHandBones.Finger,
    IHumanHandBones.IDigit
  > = {} as Record<
    IHumanHandBones.Finger,
    IHumanHandBones.IDigit
  >;
  const taken: readonly (number | undefined)[] = [
    given.index,
    undefined,
    given.ring,
    given.little,
  ];
  for (let index: number = 0; index < NAMES.length; index++) {
    const length: number = taken[index] ??
      external * HUMAN_HAND_PROPORTIONS.external[index]!;
    const web: number = WEB[index]! * length;
    const first: number = web +
      HUMAN_HAND_PROPORTIONS.joints[index]![0] * length;
    const second: number = web +
      HUMAN_HAND_PROPORTIONS.joints[index]![1] * length;
    const { spread, flexion, pip: middleBend, dip: distalBend }: IAutoMovieHumanPosture.IFinger =
      posture.fingers[KEYS[index]!];
    // Keep the plane of the spread ray. Projecting the palm again after
    // each joint reverses the bend once the finger passes the palm normal.
    const ray = humanHandJointsToward(frame, spread, 0);
    const proximal = turnHumanDigitTowardPalm(ray, frame.palmar, flexion);
    const middle: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
      ray,
      frame.palmar,
      flexion + middleBend,
    );
    const distal: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
      ray,
      frame.palmar,
      flexion + middleBend + distalBend,
    );
    const mcp: AutoMovieVector3Tuple = mcps[index]!;
    const pip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      mcp,
      AutoMovieGeometrySolidVector.scale(proximal, first),
    );
    const dip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      pip,
      AutoMovieGeometrySolidVector.scale(middle, second - first),
    );
    const tip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      dip,
      AutoMovieGeometrySolidVector.scale(distal, web + length - second),
    );
    fingers[NAMES[index]!] = { centres: [mcp, pip, dip, tip] };
  }

  // The thumb's CMC stands from the index finger's knuckle where SOMA-X's
  // template rig holds it, scaled by the wrist-to-knuckle III reach; the
  // measured metacarpal and thumb lengths run along its bones' directions.
  const cmc: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    mcps[0]!,
    AutoMovieGeometrySolidVector.sub(
      point(
        HUMAN_HAND_KNUCKLES.thumb[0] * reach,
        HUMAN_HAND_KNUCKLES.thumb[1] * reach,
        HUMAN_HAND_KNUCKLES.thumb[2] * reach,
      ),
      wrist,
    ),
  );
  const metacarpal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    posture.thumb.metacarpal.spread,
    posture.thumb.metacarpal.flexion,
  );
  const mcp: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    cmc,
    AutoMovieGeometrySolidVector.scale(metacarpal, METACARPALS[0]! * third),
  );
  const proximal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    posture.thumb.proximal.spread,
    posture.thumb.proximal.flexion,
  );
  const distal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    posture.thumb.distal.spread,
    posture.thumb.distal.flexion,
  );
  const ip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    mcp,
    AutoMovieGeometrySolidVector.scale(
      proximal,
      HUMAN_HAND_PROPORTIONS.thumbProximal * given.thumb,
    ),
  );
  const tip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    ip,
    AutoMovieGeometrySolidVector.scale(
      distal,
      (1 - HUMAN_HAND_PROPORTIONS.thumbProximal) * given.thumb,
    ),
  );
  return { fingers, thumb: { centres: [cmc, mcp, ip, tip] } };
}

/**
 * The four fingers, in radial-to-ulnar packing order.
 */
const NAMES: readonly IHumanHandBones.Finger[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/** The same fingers in the posture. */
const KEYS: readonly (keyof IHumanPosture["fingers"])[] = [
  "index",
  "middle",
  "ring",
  "little",
];

/**
 * Reddy 2024 total metacarpal lengths over the third, thumb first.
 */
const METACARPALS: readonly number[] = [0.711, 1.039, 1, 0.883, 0.797];

/**
 * The third metacarpal over the wrist centre to MET3, women and men: Reddy
 * 2024's third metacarpal length over de Leva 1996 Table 4's WJC-to-MET3.
 */
const THIRD: readonly number[] = [60.4 / 78, 66.6 / 86.2];

/**
 * De Leva Table 4 WJC-to-MET3 / WJC-to-DAC3, a bony-landmark proxy for MCP3,
 * women and men.
 */
const MET3: readonly number[] = [78 / 170.1, 86.2 / 187.9];

/**
 * Buryanov 2010 Table III, each web's height above its MCP over web-to-tip
 * length.
 */
const WEB: readonly number[] = [0.1552, 0.1533, 0.1849, 0.2472];
