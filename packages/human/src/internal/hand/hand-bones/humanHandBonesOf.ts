import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandBones,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandThumbPosture,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanDigitJointsAt } from "../../digit/digit-joints/humanDigitJointsAt";
import { turnHumanDigitTowardPalm } from "../../digit/turnHumanDigitTowardPalm";
import { humanHandJointsProximal } from "../hand-joints/humanHandJointsProximal";
import { humanHandJointsToward } from "../hand-joints/humanHandJointsToward";
import { humanHandVectorAcross } from "../hand-vector/humanHandVectorAcross";
import { humanHandBonesCrease } from "./humanHandBonesCrease";

/**
 * Place a hand without constructing or measuring a palm, digit or mesh.
 * Public lengths are measured in the straightened measuring pose; shared bind
 * flexions turn the phalanges while keeping each segment's length.
 */
export function humanHandBonesOf(
  wrist: AutoMovieVector3Tuple,
  given: IAutoMovieHumanHandMeasures,
  sex: AutoMovieHumanSex,
  scale: number,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanHandBones.IOutput {
  if (
    scale <= 0 ||
    given.length <= given.palm ||
    given.palm <= HUMAN_ARM_BONES_STYLION_WRIST * scale ||
    given.breadth <= 0 ||
    given.thumb <= 0
  )
    throw new Error(
      "A hand needs positive dimensions with hand length beyond its palm",
    );
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const along: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple([
    ...prior.along,
  ]);
  const across: AutoMovieVector3Tuple = humanHandVectorAcross(
    [...prior.across],
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    across,
    along,
  );
  const frame: IAutoMovieHumanHandFrame = {
    along,
    across,
    palmar:
      AutoMovieGeometrySolidVector.dot(palmar, [...prior.through]) >= 0
        ? palmar
        : AutoMovieGeometrySolidVector.scale(palmar, -1),
  };
  const dorsal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    frame.palmar,
    -1,
  );
  const terminal: number =
    given.length - HUMAN_ARM_BONES_STYLION_WRIST * scale;
  const reach: number = MET3[sex === "female" ? 0 : 1]! * terminal;
  const external: number = (terminal - reach) / (1 + WEB[1]!);
  const third: number = THIRD[sex === "female" ? 0 : 1]! * reach;

  // Packing is a location convention, not a claim that PIP equals MCP.
  // Contradictory dimensions report the compression of these proxies only;
  // the actual digit breadth laws retain their measured values.
  const widths: number[] = [2, 3, 4, 5].map(
    (digit: number): number =>
      humanDigitJointsAt(
        sex,
        given.length / scale,
        digit as 2 | 3 | 4 | 5,
        2,
      ).breadth * scale,
  );
  const sum: number = widths.reduce(
    (total: number, width: number): number => total + width,
    0,
  );
  const packing: number = Math.min(1, given.breadth / sum);
  if (packing < 1)
    diagnostics.push({
      producer: "definition.hand",
      level: 1,
      contract: "PIP breadth proxies fit the hand breadth",
      detail: `proxy sum ${sum} mm exceeds hand breadth ${given.breadth} mm; location proxies scaled by ${packing}, digit breadths unchanged`,
    });
  const gap: number = (given.breadth - packing * sum) / 3;
  const centres: number[] = [];
  let edge: number = given.breadth / 2;
  for (const width of widths) {
    centres.push(edge - (packing * width) / 2);
    edge -= packing * width + gap;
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
        prior.posture.arch[index]! * reach,
      ),
  );
  const fingers: Record<
    IAutoMovieHumanHandBones.Finger,
    IAutoMovieHumanHandBones.IDigit
  > = {} as Record<
    IAutoMovieHumanHandBones.Finger,
    IAutoMovieHumanHandBones.IDigit
  >;
  const taken: readonly (number | undefined)[] = [
    given.index,
    undefined,
    given.ring,
    given.little,
  ];
  for (let index: number = 0; index < NAMES.length; index++) {
    const length: number = taken[index] ?? external * prior.external[index]!;
    const web: number = WEB[index]! * length;
    const first: number = web + prior.joints[index]![0]! * length;
    const second: number = web + prior.joints[index]![1]! * length;
    const proximal: AutoMovieVector3Tuple = humanHandJointsProximal(
      index + 1,
      frame,
    );
    const middle: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
      proximal,
      frame.palmar,
      prior.posture.pip[index]!,
    );
    const distal: AutoMovieVector3Tuple = turnHumanDigitTowardPalm(
      middle,
      frame.palmar,
      prior.posture.dip[index]!,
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
    fingers[NAMES[index]!] = {
      centres: [mcp, pip, dip, tip],
      dorsal: [...dorsal],
    };
  }

  // The thumb's CMC stands from the index finger's knuckle where SOMA-X's
  // template rig holds it, scaled by the wrist-to-knuckle III reach; the
  // measured metacarpal and thumb lengths run along its bones' directions.
  const thumb: IAutoMovieHumanHandThumbPosture = prior.thumb;
  const cmc: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    mcps[0]!,
    AutoMovieGeometrySolidVector.sub(
      point(
        thumb.base[0]! * reach,
        thumb.base[1]! * reach,
        thumb.base[2]! * reach,
      ),
      wrist,
    ),
  );
  const metacarpal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    thumb.metacarpal[0]!,
    thumb.metacarpal[1]!,
  );
  const mcp: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    cmc,
    AutoMovieGeometrySolidVector.scale(metacarpal, METACARPALS[0]! * third),
  );
  const proximal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    thumb.proximal[0]!,
    thumb.proximal[1]!,
  );
  const distal: AutoMovieVector3Tuple = humanHandJointsToward(
    frame,
    thumb.distal[0]!,
    thumb.distal[1]!,
  );
  const ip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    mcp,
    AutoMovieGeometrySolidVector.scale(
      proximal,
      prior.thumbProximal * given.thumb,
    ),
  );
  const tip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    ip,
    AutoMovieGeometrySolidVector.scale(
      distal,
      (1 - prior.thumbProximal) * given.thumb,
    ),
  );
  return {
    frame,
    radialCenter: -centres[1]!,
    fingers,
    thumb: { centres: [cmc, mcp, ip, tip], dorsal: [...dorsal] },
    knuckle: mcps[1]!,
    crease: humanHandBonesCrease(
      wrist,
      mcps[1]!,
      fingers.Middle.centres[1]!,
      given.palm,
      scale,
    ),
  };
}

/**
 * The four fingers, in radial-to-ulnar packing order.
 */
const NAMES: readonly IAutoMovieHumanHandBones.Finger[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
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
