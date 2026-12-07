import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IQuadrupedJawProfile } from "./IQuadrupedJawProfile";
import type { IQuadrupedJawGeometry } from "./IQuadrupedJawGeometry";

/**
 * The jaw inside a head capsule.
 * @param head The neutral head capsule: poll, nose and radius.
 * @param profile The authored jaw construction.
 * @returns The jaw's neutral geometry.
 * @throws {RangeError} For fractions outside their ranges or a degenerate
 * head.
 */
export function geometryQuadrupedJaw(
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedJawProfile,
): IQuadrupedJawGeometry {
  if (
    profile.radius <= 0 ||
    profile.radius >= 1 ||
    profile.hinge < 0 ||
    profile.hinge >= 1
  )
    throw new RangeError(
      "A jaw needs 0 < radius < 1 and 0 <= hinge < 1 of its head",
    );
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    head.nose,
    head.poll,
  );
  const length: number = AutoMovieEngineVector3.length(span);
  if (length <= 0)
    throw new RangeError("A jaw needs a head with a positive length");
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    span,
    1 / length,
  );

  // World down with its component along the head removed: the head's ventral direction in its sagittal plane.
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled({ x: 0, y: -1, z: 0 }, along, along.y),
  );
  const radius: number = profile.radius * head.headRadius;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    down,
    head.headRadius - radius,
  );
  return {
    hinge: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.addScaled(
        head.poll,
        along,
        profile.hinge * length,
      ),
      offset,
    ),
    chin: AutoMovieEngineVector3.add(head.nose, offset),
    radius,
    axis: AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(along, down),
    ),
  };
}
