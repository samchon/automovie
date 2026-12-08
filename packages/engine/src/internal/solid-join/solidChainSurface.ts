import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftCapSource } from "../../geometry/AutoMovieEngineLoftCapSource";
import { AutoMovieEngineLoftChain } from "../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftJet } from "../../geometry/AutoMovieEngineLoftJet";
import { AutoMovieEngineLoftPoint } from "../../geometry/AutoMovieEngineLoftPoint";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineLoftAdmissionError } from "../loft/AutoMovieEngineLoftAdmissionError";

export function solidChainSurface(
  chain: IAutoMovieLoftChain,
): IAutoMovieSolidSurface | null {
  if (chain.solid !== undefined) {
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return surface.name === chain.name &&
      surface.orientation === chain.orientation
      ? surface
      : null;
  }
  if (!AutoMovieEngineLoftJet.carries(chain)) return null;

  // The outward sign at one regular point; a smooth closed tube keeps it
  // everywhere, since its normal never passes through zero.
  const first: number = chain.layers[0]!.y;
  const last: number = chain.layers[chain.layers.length - 1]!.y;
  const domain: [number, number] = AutoMovieEngineLoftCapSource.bounds(chain);
  const middle: number = (first + last) / 2;
  let j: IAutoMovieLoftSurfaceJet;
  try {
    j = AutoMovieEngineLoftJet.at(chain, middle, 0);
  } catch (error: unknown) {
    if (error instanceof AutoMovieEngineLoftAdmissionError) return null;
    throw error;
  }
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    j.s,
    j.t,
  );
  const size: number = Math.hypot(...normal);
  if (size <= 0) return null;
  let sign: 1 | -1;
  if (chain.orientation !== undefined) {
    if (chain.orientation !== 1 && chain.orientation !== -1) return null;
    sign = chain.orientation;
  } else {
    const out: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      j.p,
      AutoMovieEngineLoftChain.axis(chain, middle),
    );
    const facing: number = AutoMovieEngineSolidVector.dot(normal, out);
    if (Math.abs(facing) <= 0) return null;
    sign = facing > 0 !== (chain.mirrored === true) ? 1 : -1;
  }

  return {
    name: chain.name,
    period: 2 * Math.PI,
    domain,
    orientation: sign,
    point: (u: number, v: number): AutoMovieVector3Tuple => {
      if (u < domain[0] || u > domain[1])
        throw new AutoMovieEngineLoftAdmissionError(
          "The requested point is outside the loft's owned original domain.",
        );
      return AutoMovieEngineLoftPoint.point(chain, u, v);
    },
    jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => {
      if (u < domain[0] || u > domain[1])
        throw new AutoMovieEngineLoftAdmissionError(
          "The requested jet is outside the loft's owned original domain.",
        );
      const q: IAutoMovieLoftSurfaceJet = AutoMovieEngineLoftJet.at(
        chain,
        u,
        v,
      );
      return { p: q.p, u: q.s, v: q.t, uu: q.ss, uv: q.st, vv: q.tt };
    },
  };
}
