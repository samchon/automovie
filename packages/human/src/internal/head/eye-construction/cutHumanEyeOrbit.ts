import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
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
  phaseTimer?: IHumanConstructionPhaseTimer,
): IAutoMovieConstructionNode {
  function measureIf<T>(name: string, fn: () => T): T {
    return phaseTimer === undefined ? fn() : phaseTimer.measure(name, fn);
  }
  if (!(params.conjunctivalGapMm > 0 && Number.isFinite(params.conjunctivalGapMm)))
    throw new Error("orbital pocket requires positive conjunctivalGapMm");
  const trunk: IAutoMovieViewPart | undefined = sources.get(hostFace);
  if (trunk === undefined)
    throw new Error("eyelid port cut requires the host trunk source");
  const [positive, negative]: readonly [
    IAutoMovieViewPart,
    IAutoMovieViewPart,
  ] = measureIf(
    "eye.cut.pocketPart",
    (): readonly [IAutoMovieViewPart, IAutoMovieViewPart] => {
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
      const pos: IAutoMovieViewPart = humanEyeLoft(
        "eye.pocket",
        gaze,
        gaze.origin,
        1,
        shape,
      );
      const neg: IAutoMovieViewPart = humanEyeLoft(
        "eye.pocket.mirror",
        gaze,
        gaze.origin,
        -1,
        shape,
      );
      return [pos, neg];
    },
  );
  sources.set(positive.name, positive);
  sources.set(negative.name, negative);
  return measureIf(
    "eye.cut.eyelidPort",
    (): IAutoMovieConstructionNode =>
      attachHumanEyelidPort(
        placed,
        host,
        trunk,
        [positive, negative],
        params.eyelidPort,
        hostSurface,
        lofts,
      ),
  );
}
