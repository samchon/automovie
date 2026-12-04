import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis, IAutoMovieHumanLegLaw } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";
import { AutoMovieHumanLegVector } from "../../../generation/AutoMovieHumanLegVector";

import { ANKLE_REACH } from "./ANKLE_REACH";
import { prepareBare } from "./prepareBare";

export function preparePoints(
  family: IAutoMovieHumanLegLaw.IFamily,
): (s: number, frame: IAutoMovieHumanLegAxis.IFrame | null) => AutoMovieVector3Tuple[] {
  const bare = prepareBare(family);
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (s, frame): AutoMovieVector3Tuple[] =>
    readPoints(family, bare, smooth, s, frame);
}

function readPoints(
  family: IAutoMovieHumanLegLaw.IFamily,
  bare: (u: number) => IAutoMovieHumanLegLaw.IBare,
  smooth: (ratio: number) => number,
  s: number,
  frame: IAutoMovieHumanLegAxis.IFrame | null,
): AutoMovieVector3Tuple[] {
  const u: number = (s - family.bottom) / family.length;
  const b: IAutoMovieHumanLegLaw.IBare = bare(u);
  const low: number = 1 - smooth(u / ANKLE_REACH);
  const f: IAutoMovieHumanLegAxis.IFrame = frame ?? {
    origin: [b.centre[0], s, b.centre[1]],
    u: [1, 0, 0],
    v: [0, 0, 1],
    n: [0, 1, 0],
  };
  const centre: AutoMovieVector3Tuple = [b.centre[0], s, b.centre[1]];
  const cx: number = AutoMovieHumanLegVector.dot(
    AutoMovieHumanLegVector.sub(centre, f.origin),
    f.u,
  );
  const cz: number = AutoMovieHumanLegVector.dot(
    AutoMovieHumanLegVector.sub(centre, f.origin),
    f.v,
  );
  return AutoMovieHumanLegSampling.PHASES.map(
    (t: number, m: number): AutoMovieVector3Tuple => {
      const r: number = b.radii[m]! + low * family.ankleResidual[m]!;
      const h: number = low * family.ankleLift[m]!;
      const x: number = cx + r * Math.cos(t);
      const z: number = cz + r * Math.sin(t);
      return [0, 1, 2].map(
        (c: number): number =>
          f.origin[c]! + x * f.u[c]! + z * f.v[c]! + h * f.n[c]!,
      ) as AutoMovieVector3Tuple;
    },
  );
}
