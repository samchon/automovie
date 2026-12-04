import { AutoMovieEngineLoftRelief, AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkSection, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { taut } from "./taut";

export function acrossFront(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
): number {
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);
  const A: number = AutoMovieHumanTrunkQuadrant.phase(
    AutoMovieHumanTrunkGuides.KNOT.anteriorAxillary,
  );
  function at(t: number): AutoMovieVector3Tuple {
    const p: [number, number, number, number] = AutoMovieEngineSplineCurve.evaluate(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      t,
    );
    let x: number = p[0];
    let z: number = p[1];
    for (const r of reliefs) {
      const d: number = AutoMovieEngineLoftRelief.height(r, s.y, t)[0];
      x += d * r.axis[0];
      z += d * r.axis[2];
    }
    return [x, s.y, z];
  }
  // From the right fold point over the front to the left one; the tape
  // bridges the hollow between the breasts, so the midline is not an end.
  const points: AutoMovieVector3Tuple[] = [];
  for (let i: number = -59; i < 60; i++) points.push(at(A * (i / 60)));
  return taut(at(-A), at(A), [1, 0, 0], points);
}
