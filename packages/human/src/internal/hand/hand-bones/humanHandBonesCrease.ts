import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";

/**
 * Public stylion-to-crease length on the straightened measuring path,
 * carried onto the proximal phalanx in the bind. The shared WJC offset and
 * MCP reach are removed once before that transport.
 */
export function humanHandBonesCrease(
  wrist: AutoMovieVector3Tuple,
  mcp: AutoMovieVector3Tuple,
  pip: AutoMovieVector3Tuple,
  palm: number,
  scale: number,
): AutoMovieVector3Tuple {
  const after: number =
    palm -
    HUMAN_ARM_BONES_STYLION_WRIST * scale -
    AutoMovieGeometrySolidVector.norm(
      AutoMovieGeometrySolidVector.sub(mcp, wrist),
    );
  return AutoMovieGeometrySolidVector.add(
    mcp,
    AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometryVector3.normalizeTuple(
        AutoMovieGeometrySolidVector.sub(pip, mcp),
      ),
      after,
    ),
  );
}
