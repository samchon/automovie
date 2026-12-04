import type { IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadMassPart } from "@automovie/interface";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";

import { HEIGHT_DEPTH } from "./HEIGHT_DEPTH";

export function cervical(
  plan: IAutoMovieHumanHeadLayout,
): IAutoMovieHumanHeadMassPart.CervicalResult {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const dx: number = m.subnasale[0] - m.pogonion[0];
  const dy: number = m.subnasale[1] - m.pogonion[1];
  const up: number = Math.atan2(dy, dx);
  const throat: number =
    up + (AutoMovieHumanHeadPrior.PRIOR.mandible.throatAngle * Math.PI) / 180;
  const ux: number = Math.cos(throat);
  const uy: number = Math.sin(throat);
  const determinant: number = dx * uy - dy * ux;
  if (determinant === 0)
    throw new Error("Head clinical Gn' has no Sn-Pg'/C-Me' intersection");
  const t: number =
    ((m.menton[0] - m.pogonion[0]) * uy -
      (m.menton[1] - m.pogonion[1]) * ux) /
    determinant;
  const gn: [number, number] = [
    m.pogonion[0] + t * dx,
    m.pogonion[1] + t * dy,
  ];
  const depth: number =
    Math.hypot(m.subnasale[0] - gn[0], m.subnasale[1] - gn[1]) / HEIGHT_DEPTH;
  return [gn[0] + depth * ux, gn[1] + depth * uy];
}
