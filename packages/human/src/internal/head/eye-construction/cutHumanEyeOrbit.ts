import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { attachHumanEyelidPort } from "../eyelid-port/attachHumanEyelidPort";
import type { IHumanEyeConstructionParams } from "./IHumanEyeConstructionParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import type { IHumanEyePlacement } from "./IHumanEyePlacement";
import { humanEyeGazeFrame } from "./humanEyeGazeFrame";
import { humanEyeGlobeProfile } from "./humanEyeGlobeProfile";
import { humanEyeLoft } from "./humanEyeLoft";

/**
 * Open bilateral palpebral fissures in a head wall and carve recessed orbital
 * pockets grown from the seated globe surface by `params.conjunctivalGapMm`.
 *
 * Geometric basis: homothetic scaling about the gaze origin by
 * `(R + conjunctivalGapMm) / R` yields exact radial clearance
 * `conjunctivalGapMm` at the globe equator and strictly positive outward
 * clearance along every ray of the star-shaped globe without self-intersection.
 *
 * Provisional limitation: uniform homothetic scaling is an immature
 * approximation of the conjunctival sac; anatomical orbits combine a thin
 * anterior tear-film gap with deeper superior and inferior conjunctival
 * fornices behind the tarsal plates.
 */
export function cutHumanEyeOrbit(
  placed: IHumanEyePlacement,
  host: IAutoMovieConstructionNode,
  hostFace: string,
  sources: Map<string, IAutoMovieViewPart>,
  params: IHumanEyeConstructionParams,
  hostSurface?: IAutoMovieSolidSurface,
  lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
): IAutoMovieConstructionNode {
  if (!(params.conjunctivalGapMm > 0))
    throw new Error("orbital pocket requires positive conjunctivalGapMm");
  const trunk: IAutoMovieViewPart | undefined = sources.get(hostFace);
  if (trunk === undefined)
    throw new Error("eyelid port cut requires the host trunk source");
  const gaze: IAutoMovieHumanSegmentFrame = humanEyeGazeFrame(placed);
  const radius: number = params.globeDiameterMm / 2;
  const grown: number = (radius + params.conjunctivalGapMm) / radius;
  const shape: IHumanEyeGlobeSection[] = humanEyeGlobeProfile(
    params,
  ).sections.map(
    (row: IHumanEyeGlobeSection): IHumanEyeGlobeSection => ({
      station: row.station * grown,
      upper: row.upper * grown,
      lower: row.lower * grown,
      lateral: row.lateral * grown,
      medial: row.medial * grown,
    }),
  );
  const positive: IAutoMovieViewPart = humanEyeLoft(
    "eye.pocket",
    gaze,
    gaze.origin,
    1,
    shape,
  );
  const negative: IAutoMovieViewPart = humanEyeLoft(
    "eye.pocket.mirror",
    gaze,
    gaze.origin,
    -1,
    shape,
  );
  sources.set(positive.name, positive);
  sources.set(negative.name, negative);
  return attachHumanEyelidPort(
    placed,
    host,
    trunk,
    [positive, negative],
    params.eyelidPort,
    hostSurface,
    lofts,
  );
}
