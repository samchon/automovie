import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkQuadrant } from "@automovie/interface";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";

export function phaseAt(
  controls: readonly number[],
  side: IAutoMovieHumanTrunkQuadrant.Side,
  z: number,
): number {
  const widest: number = AutoMovieHumanTrunkQuadrant.phase(70);
  let lo: number = side === "front" ? 0 : widest;
  let hi: number = side === "front" ? widest : Math.PI;

  for (let k: number = 0; k < 40; k++) {
    const mid: number = (lo + hi) / 2;
    const zm: number = AutoMovieEngineSplineCurve.evaluate(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      mid,
    )[1];

    // Lateral place rises with phase on the front and falls with it on the back.
    if (zm < z === (side === "front")) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
