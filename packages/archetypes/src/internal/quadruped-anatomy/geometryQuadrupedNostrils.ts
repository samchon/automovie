import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { UP } from "../world-axes/UP";
import type { IQuadrupedNostrilsGeometry } from "./IQuadrupedNostrilsGeometry";
import type { IQuadrupedNostrilsProfile } from "./IQuadrupedNostrilsProfile";

/**
 * The nostrils inside a head capsule.
 * @param head The neutral head capsule: poll, nose and radius.
 * @param profile The authored construction.
 * @returns Their neutral geometry.
 * @throws {RangeError} For fractions outside their ranges or a degenerate
 * head.
 */
export function geometryQuadrupedNostrils(
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedNostrilsProfile,
): IQuadrupedNostrilsGeometry {
  if (
    profile.radius <= 0 ||
    profile.radius >= 1 ||
    profile.back < 0 ||
    profile.back >= 1
  )
    throw new RangeError(
      "Nostrils need 0 < radius < 1 and 0 <= back < 1 of their head",
    );
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    head.nose,
    head.poll,
  );
  const length: number = AutoMovieEngineVector3.length(span);
  if (length <= 0)
    throw new RangeError("Nostrils need a head with a positive length");
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    span,
    1 / length,
  );
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(UP, along),
  );
  const radius: number = profile.radius * head.headRadius;
  const reach: number = head.headRadius - radius;
  function side(sign: number): IAutoMovieVector3 {
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(lateral, sign),
        AutoMovieEngineVector3.scale(along, 1 - profile.back),
      ),
    );
    return AutoMovieEngineVector3.addScaled(head.nose, direction, reach);
  }
  return { left: side(1), right: side(-1), radius };
}
