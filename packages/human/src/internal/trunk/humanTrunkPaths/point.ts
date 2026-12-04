import { AutoMovieEngineLoftRelief, AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

export function point(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
  z: number,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  controls: number[] = AutoMovieHumanTrunkRing.controls(s),
): AutoMovieVector3Tuple {
  const L: number = AutoMovieHumanTrunkQuadrant.phase(
    AutoMovieHumanTrunkGuides.KNOT.midAxillary,
  );
  const S: number = AutoMovieHumanTrunkQuadrant.phase(
    AutoMovieHumanTrunkGuides.KNOT.backMidline,
  );
  // Phase rises with z on the front and falls with it on the back.
  let lo: number = side === "front" ? 0 : L;
  let hi: number = side === "front" ? L : S;
  function zAt(t: number): number {
    return AutoMovieEngineSplineCurve.evaluate(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      t,
    )[1];
  }
  for (let k: number = 0; k < 40; k++) {
    const mid: number = (lo + hi) / 2;
    const rising: boolean = side === "front";
    if (zAt(mid) < z === rising) lo = mid;
    else hi = mid;
  }
  const t: number = (lo + hi) / 2;
  const p: [number, number, number, number] = AutoMovieEngineSplineCurve.evaluate(
    controls,
    AutoMovieHumanTrunkQuadrant.ORDER,
    t,
  );
  let x: number = p[0];
  let y: number = s.y;
  let zz: number = p[1];
  for (const r of reliefs) {
    const d: number = AutoMovieEngineLoftRelief.height(r, s.y, t)[0];
    x += d * r.axis[0];
    y += d * r.axis[1];
    zz += d * r.axis[2];
  }
  return [x, y, zz];
}
