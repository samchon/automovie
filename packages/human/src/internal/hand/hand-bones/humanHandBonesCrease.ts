import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    AutoMovieCoreSolidVector.norm(
      AutoMovieCoreSolidVector.sub(mcp, wrist),
    );
  return AutoMovieCoreSolidVector.add(
    mcp,
    AutoMovieCoreSolidVector.scale(
      AutoMovieCoreVector3.normalizeTuple(
        AutoMovieCoreSolidVector.sub(pip, mcp),
      ),
      after,
    ),
  );
}
