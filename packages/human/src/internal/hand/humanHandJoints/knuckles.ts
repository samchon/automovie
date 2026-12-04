import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHandJoints, IAutoMovieHumanHandMeasures } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";

import { STYLION } from "./STYLION";

export function knuckles(
  crease: AutoMovieVector3Tuple,
  hand: IAutoMovieHumanHandMeasures,
  roots: AutoMovieVector3Tuple[],
): IAutoMovieHumanHandJoints {
  const along: AutoMovieVector3Tuple = [
    ...AutoMovieHumanArmPrior.PRIOR.hand.along,
  ];
  const centre: AutoMovieVector3Tuple = crease;
  const reach: number =
    hand.palm - STYLION - WEB_HEIGHT * (hand.length - hand.palm);
  const third: number = THIRD_METACARPAL * reach;
  const middle: AutoMovieVector3Tuple = roots[2]!;
  const toward: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(middle, centre),
  );
  const head: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    centre,
    AutoMovieEngineSolidVector.scale(toward, reach),
  );
  const base: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    head,
    AutoMovieEngineSolidVector.scale(toward, third),
  );
  const mcps: AutoMovieVector3Tuple[] = roots.map(
    (root: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple => {
      if (i === 0) return [0, 0, 0];
      const offset: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        root,
        middle,
      );
      const level: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        offset,
        AutoMovieEngineSolidVector.scale(
          along,
          AutoMovieEngineSolidVector.dot(offset, along),
        ),
      );
      const own: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
        base,
        level,
      );
      return AutoMovieEngineSolidVector.add(
        own,
        AutoMovieEngineSolidVector.scale(
          AutoMovieEngineVector3.normalizeTuple(
            AutoMovieEngineSolidVector.sub(root, own),
          ),
          METACARPALS[i]! * third,
        ),
      );
    },
  );
  const cmc: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    AutoMovieEngineSolidVector.add(crease, roots[0]!),
    0.5,
  );
  mcps[0] = AutoMovieEngineSolidVector.add(
    cmc,
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineVector3.normalizeTuple(
        AutoMovieEngineSolidVector.sub(roots[0]!, cmc),
      ),
      METACARPALS[0]! * third,
    ),
  );
  return { cmc, mcps };
}

/*
 * The middle finger's web above its MCP joint as a share of its web-to-tip
 * length (Buryanov and Kotiuk 2010 Table III): the knuckle stands that far
 * below the webs the palm length reaches, so it never passes them.
 */
const WEB_HEIGHT: number = 0.1533;

/*
 * Third metacarpal over the wrist centre to its head (de Leva's MET3 and Reddy's CT, `docs/anatomy/hand.md`).
 */
const THIRD_METACARPAL: number = 0.774;

/*
 * Metacarpal lengths over the third, thumb to little (Reddy 2024, sexes
 * pooled; `docs/anatomy/hand.md`).
 */
const METACARPALS: readonly number[] = [0.711, 1.039, 1, 0.883, 0.797];
