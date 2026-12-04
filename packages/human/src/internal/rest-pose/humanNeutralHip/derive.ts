import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanNeutralBody, IAutoMovieHumanNeutralHip } from "@automovie/interface";
import { AutoMovieHumanNeutralTurn } from "../../../skeleton/AutoMovieHumanNeutralTurn";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { STEP } from "./STEP";

export function derive(
  body: IAutoMovieHumanNeutralBody,
  rings: readonly IAutoMovieHumanChainRings[],
  side: "left" | "right",
): IAutoMovieHumanNeutralHip.IOutput {
  const s: number = side === "left" ? 1 : -1;
  const bind: AutoMovieVector3Tuple = body.direction(`${side}UpperLeg`);
  const hip: AutoMovieVector3Tuple = body.byBone.get(
    `${side}UpperLeg`,
  )!.position;
  const leg: IAutoMovieHumanChainRings | undefined = rings.find(
    (r: IAutoMovieHumanChainRings): boolean => r.chain === `leg.${side}`,
  );
  function target(degrees: number): AutoMovieVector3Tuple {
    const a: number = (degrees * Math.PI) / 180;
    return [0, -Math.cos(a), s * Math.sin(a)];
  }
  const plumb: IAutoMovieHumanNeutralHip.IOutput = {
    turn: AutoMovieHumanNeutralTurn.arc(bind, AutoMovieHumanNeutralTurn.DOWN),
    resting: 0,
  };
  if (leg === undefined || leg.stations.length < 2) return plumb;

  // The skin under the crotch: every ring below the chain's top one.
  const top: number = leg.stations.length - 1;
  const points: AutoMovieVector3Tuple[] = [];
  for (let k: number = 0; k < top * leg.phases; k++)
    points.push([
      leg.points[3 * k]!,
      leg.points[3 * k + 1]!,
      leg.points[3 * k + 2]!,
    ]);

  // The bind's own abduction in the frontal plane bounds the scan.
  const limit: number = (Math.atan2(s * bind[2], -bind[1]) * 180) / Math.PI;
  for (let degrees: number = 0; degrees < limit; degrees += STEP) {
    const turn: AutoMovieQuaternionTuple = AutoMovieHumanNeutralTurn.arc(
      bind,
      target(degrees),
    );
    const clear: boolean = points.every(
      (p: AutoMovieVector3Tuple): boolean => {
        const q: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.add(
          hip,
          AutoMovieHumanSkeletonMath.rotate(
            turn,
            AutoMovieHumanSkeletonMath.sub(p, hip),
          ),
        );
        return s * q[2] >= Math.min(0, s * p[2]);
      },
    );
    if (clear) return { turn, resting: degrees };
  }
  return {
    turn: AutoMovieHumanNeutralTurn.arc(bind, target(Math.max(0, limit))),
    resting: Math.max(0, limit),
  };
}
