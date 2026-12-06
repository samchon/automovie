import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { UP } from "../world-axes/UP";

import type { IQuadrupedLipProfile } from "./IQuadrupedLipProfile";
import type { IQuadrupedLipGeometry } from "./IQuadrupedLipGeometry";

/**
 * The lip inside a head capsule.
 * @param head The neutral head capsule: poll, nose and radius.
 * @param profile The authored lip construction.
 * @returns The lip's neutral geometry.
 * @throws {RangeError} For fractions outside their ranges or a degenerate
 * head.
 */
export function geometryQuadrupedLip(
  head: Pick<
    AutoMovieArchetypeQuadrupedBody.IRig,
    "poll" | "nose" | "headRadius"
  >,
  profile: IQuadrupedLipProfile,
): IQuadrupedLipGeometry {
  if (
    profile.radius <= 0 ||
    profile.radius >= 1 ||
    profile.root < 0 ||
    profile.root >= 1
  )
    throw new RangeError(
      "A lip needs 0 < radius < 1 and 0 <= root < 1 of its head",
    );
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    head.nose,
    head.poll,
  );
  const length: number = AutoMovieEngineVector3.length(span);
  if (length <= 0)
    throw new RangeError("A lip needs a head with a positive length");
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    span,
    1 / length,
  );

  // World up with its component along the head removed: the head's dorsal direction in its sagittal plane.
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(UP, along, -along.y),
  );
  const radius: number = profile.radius * head.headRadius;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    head.headRadius - radius,
  );
  return {
    root: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.addScaled(
        head.poll,
        along,
        profile.root * length,
      ),
      offset,
    ),
    tip: AutoMovieEngineVector3.add(head.nose, offset),
    radius,
  };
}
