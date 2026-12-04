import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmPrior, IAutoMovieHumanHandDigit, IAutoMovieHumanHandFinger, IAutoMovieHumanHandFrame, IAutoMovieHumanHandJoints, IAutoMovieHumanHandScales, IAutoMovieHumanThumbBones } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanHandDigitBones } from "../../../generation/AutoMovieHumanHandDigitBones";
import { AutoMovieHumanHandPosture } from "../../../generation/AutoMovieHumanHandPosture";

export function of(
  d: IAutoMovieHumanHandDigit,
  joints: IAutoMovieHumanHandJoints,
  hand: IAutoMovieHumanHandScales,
  map: IAutoMovieHumanThumbBones.OfMap,
): IAutoMovieHumanHandFinger {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    AutoMovieHumanArmPrior.PRIOR.hand;
  const root: AutoMovieVector3Tuple = map(d.centre);
  const mcp: AutoMovieVector3Tuple = joints.mcps[0]!;
  const frame: IAutoMovieHumanHandFrame = joints.frame!;
  const lead: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.sub(mcp, root),
  );
  const metacarpal: AutoMovieVector3Tuple =
    AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.sub(mcp, joints.cmc),
    );

  // Each phalanx follows the bone before it, turned toward the palm by its
  // joint's resting flexion (`AutoMovieHumanHandPosture.thumbRest`), as a
  // finger's phalanges follow theirs.
  const rest: IOfRest = AutoMovieHumanHandPosture.thumbRest();
  const d1: AutoMovieVector3Tuple = bend(metacarpal, frame.palmar, rest.mcp);
  const d2: AutoMovieVector3Tuple = bend(d1, frame.palmar, rest.ip);
  const p1: number = prior.thumbProximal * hand.thumb;

  const out: IAutoMovieHumanHandFinger = AutoMovieHumanHandDigitBones.onBones(
    d,
    root,
    [
      { direction: metacarpal, length: lead },
      { direction: d1, length: p1 },
      { direction: d2, length: hand.thumb - p1 },
    ],
    0,
    [lead, lead + p1],
    hand,
  );
  return { ...out, external: hand.thumb };
}

/*
 * A direction turned toward the palm, square to itself, by degrees.
 */
function bend(
  dir: AutoMovieVector3Tuple,
  palmar: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieVector3Tuple {
  const n: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(
      palmar,
      AutoMovieEngineSolidVector.scale(
        dir,
        AutoMovieEngineSolidVector.dot(palmar, dir),
      ),
    ),
  );
  const r: number = (degrees * Math.PI) / 180;

  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(dir, Math.cos(r)),
      AutoMovieEngineSolidVector.scale(n, Math.sin(r)),
    ),
  );
}

interface IOfRest {
  mcp: number;
  ip: number;
}
