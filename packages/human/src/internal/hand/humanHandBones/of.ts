import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSex, AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanHandBones, IAutoMovieHumanHandFrame, IAutoMovieHumanHandMeasures, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanDigitJoints } from "../../../generation/AutoMovieHumanDigitJoints";
import { AutoMovieHumanHandJoints } from "../../../generation/AutoMovieHumanHandJoints";
import { AutoMovieHumanHandPosture } from "../../../generation/AutoMovieHumanHandPosture";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";

import { crease } from "./crease";

export function of(
  wrist: AutoMovieVector3Tuple,
  given: IAutoMovieHumanHandMeasures,
  sex: AutoMovieHumanSex,
  scale: number,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanHandBones.IOutput {
  if (
    scale <= 0 ||
    given.length <= given.palm ||
    given.palm <= AutoMovieHumanHandJoints.STYLION * scale ||
    given.breadth <= 0 ||
    given.thumb <= 0
  )
    throw new Error(
      "A hand needs positive dimensions with hand length beyond its palm",
    );
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
  const along: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple([
    ...prior.along,
  ]);
  const across: AutoMovieVector3Tuple = AutoMovieHumanHandVector.across(
    [...prior.across],
    along,
  );
  const palmar: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    across,
    along,
  );
  const frame: IAutoMovieHumanHandFrame = {
    along,
    across,
    palmar:
      AutoMovieEngineSolidVector.dot(palmar, [...prior.through]) >= 0
        ? palmar
        : AutoMovieEngineSolidVector.scale(palmar, -1),
  };
  const dorsal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    frame.palmar,
    -1,
  );
  const terminal: number =
    given.length - AutoMovieHumanHandJoints.STYLION * scale;
  const reach: number = MET3[sex === "female" ? 0 : 1]! * terminal;
  const external: number = (terminal - reach) / (1 + WEB[1]!);
  const third: number = THIRD * reach;

  // Packing is a location convention, not a claim that PIP equals MCP.
  // Contradictory dimensions report the compression of these proxies only;
  // the actual digit breadth laws retain their measured values.
  const widths: number[] = [2, 3, 4, 5].map(
    (digit: number): number =>
      AutoMovieHumanDigitJoints.at(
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
    return AutoMovieEngineSolidVector.add(
      wrist,
      AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(along, a),
        AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.scale(across, b),
          AutoMovieEngineSolidVector.scale(frame.palmar, c),
        ),
      ),
    );
  }
  const mcps: AutoMovieVector3Tuple[] = centres.map(
    (b: number, index: number): AutoMovieVector3Tuple =>
      point(reach - third + METACARPALS[index + 1]! * third, b - centres[1]!),
  );
  const fingers: Record<
    IAutoMovieHumanHandBones.Finger,
    IAutoMovieHumanHandBones.IDigit
  > = {} as Record<
    IAutoMovieHumanHandBones.Finger,
    IAutoMovieHumanHandBones.IDigit
  >;
  for (let index: number = 0; index < NAMES.length; index++) {
    const length: number = external * prior.external[index]!;
    const web: number = WEB[index]! * length;
    const first: number = web + prior.joints[index]![0]! * length;
    const second: number = web + prior.joints[index]![1]! * length;
    const proximal: AutoMovieVector3Tuple = AutoMovieHumanHandJoints.proximal(
      index + 1,
      frame,
    );
    const middle: AutoMovieVector3Tuple = bend(
      proximal,
      frame.palmar,
      prior.posture.pip[index]!,
    );
    const distal: AutoMovieVector3Tuple = bend(
      middle,
      frame.palmar,
      prior.posture.dip[index]!,
    );
    const mcp: AutoMovieVector3Tuple = mcps[index]!;
    const pip: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      mcp,
      AutoMovieEngineSolidVector.scale(proximal, first),
    );
    const dip: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      pip,
      AutoMovieEngineSolidVector.scale(middle, second - first),
    );
    const tip: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      dip,
      AutoMovieEngineSolidVector.scale(distal, web + length - second),
    );
    fingers[NAMES[index]!] = {
      centres: [mcp, pip, dip, tip],
      dorsal: [...dorsal],
    };
  }

  // Transfer only the prior's direction from [crease, 0, 0] to the thenar
  // branch centre. That nominal axial crease is not the old skin loop's
  // mean or an observed WJC. Similarity transfer keeps this dimensionless
  // direction: no independent hand-depth measurement exists here. The CMC
  // meets the same base-level plane as the other metacarpals, radial and
  // palmar of the wrist; the measured MC length continues along that ray.
  const ray: AutoMovieVector3Tuple = [
    prior.branch - prior.crease,
    prior.thenar.b,
    prior.thenar.c,
  ];
  const base: number = reach - third;
  const cmc: AutoMovieVector3Tuple = point(
    base,
    (base * ray[1]) / ray[0],
    (base * ray[2]) / ray[0],
  );
  const metacarpal: AutoMovieVector3Tuple =
    AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(along, ray[0]),
        AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.scale(across, ray[1]),
          AutoMovieEngineSolidVector.scale(frame.palmar, ray[2]),
        ),
      ),
    );
  const mcp: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    cmc,
    AutoMovieEngineSolidVector.scale(metacarpal, METACARPALS[0]! * third),
  );
  const rest: IOfRest = AutoMovieHumanHandPosture.thumbRest();
  const proximal: AutoMovieVector3Tuple = bend(
    metacarpal,
    frame.palmar,
    rest.mcp,
  );
  const distal: AutoMovieVector3Tuple = bend(proximal, frame.palmar, rest.ip);
  const ip: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    mcp,
    AutoMovieEngineSolidVector.scale(
      proximal,
      prior.thumbProximal * given.thumb,
    ),
  );
  const tip: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    ip,
    AutoMovieEngineSolidVector.scale(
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
    crease: crease(
      wrist,
      mcps[1]!,
      fingers.Middle.centres[1]!,
      given.palm,
      scale,
    ),
  };
}

interface IOfRest {
  mcp: number;
  ip: number;
}

/*
 * The four fingers, in radial-to-ulnar packing order.
 */
const NAMES: readonly IAutoMovieHumanHandBones.Finger[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/*
 * Reddy 2024 total metacarpal lengths over the third, thumb first.
 */
const METACARPALS: readonly number[] = [0.711, 1.039, 1, 0.883, 0.797];

/*
 * Retained third-MC/reach convention across de Leva/Reddy datums; exact
 * aggregation unrecovered.
 */
const THIRD: number = 0.774;

/*
 * De Leva Table 4 WJC-to-MET3 / WJC-to-DAC3, a bony-landmark proxy for MCP3,
 * women and men.
 */
const MET3: readonly number[] = [78 / 170.1, 86.2 / 187.9];

/*
 * Buryanov 2010 Table III, each web's height above its MCP over web-to-tip
 * length.
 */
const WEB: readonly number[] = [0.1552, 0.1533, 0.1849, 0.2472];

/*
 * Turn a phalanx toward the palm by its shared bind angle, retaining unit
 * length.
 */
function bend(
  direction: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const normal: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(
      palmar,
      AutoMovieEngineSolidVector.scale(
        direction,
        AutoMovieEngineSolidVector.dot(palmar, direction),
      ),
    ),
  );
  const angle: number = (degrees * Math.PI) / 180;
  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(direction, Math.cos(angle)),
      AutoMovieEngineSolidVector.scale(normal, Math.sin(angle)),
    ),
  );
}
