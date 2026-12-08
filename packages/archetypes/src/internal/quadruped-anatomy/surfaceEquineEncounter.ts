import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { EQUINE_ENCOUNTER_REGIONS } from "./EQUINE_ENCOUNTER_REGIONS";
import type { IEquineEncounterBar } from "./IEquineEncounterBar";
import type { IEquineEncounterRegion } from "./IEquineEncounterRegion";
import type { IEquineEncounterSurface } from "./IEquineEncounterSurface";
import type { IQuadrupedBarrelSurface } from "./IQuadrupedBarrelSurface";
import { barEquineEncounter } from "./barEquineEncounter";
import { surfaceQuadrupedBarrel } from "./surfaceQuadrupedBarrel";

/**
 * A region's surface point facing a world point, on a sample's bar: at the
 * region's share along the bar, or, when `facing`, at the foot of the
 * perpendicular from the point onto the bar (kept within its middle), so an
 * approach from that point meets the surface end-on.
 */
export function surfaceEquineEncounter<Id extends string, D extends string>(
  sample: AutoMovieArchetypeRide.ISample<Id, D>,
  region: AutoMovieArchetypeEquineEncounterCue.Region,
  toward: IAutoMovieVector3,
  facing: boolean,
): IEquineEncounterSurface {
  const where: IEquineEncounterRegion = EQUINE_ENCOUNTER_REGIONS[region];
  const shape: IEquineEncounterBar = barEquineEncounter(
    sample.archetype,
    where.bar,
  );
  const start: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    sample.placement,
    shape.from,
  );
  const end: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    sample.placement,
    shape.to,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(end, start),
  );
  const span: number = AutoMovieEngineVector3.distance(start, end);
  const along: number = facing
    ? Math.min(
        0.9,
        Math.max(
          0.1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(toward, start),
            axis,
          ) / span,
        ),
      )
    : where.along;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    start,
    end,
  )(along);
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    toward,
    centre,
  );
  const radial: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      out,
      axis,
      -AutoMovieEngineVector3.dot(out, axis),
    ),
  );
  const side: IQuadrupedBarrelSurface = surfaceQuadrupedBarrel(
    shape.section,
    AutoMovieEngineQuaternion.rotateVector(
      sample.placement.rotation,
      shape.lateral,
    ),
    radial,
  );
  return {
    point: AutoMovieEngineVector3.addScaled(centre, radial, side.reach),
    normal: side.normal,
  };
}
