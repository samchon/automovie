import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";

/**
 * Public stylion-to-crease length on the straightened measuring path,
 * carried onto the proximal phalanx in the bind. The shared WJC offset and
 * MCP reach are removed once before that transport.
 *
 * @evidence contracts/common.md#principled-implementation Subtracts the shared stylion/WJC offset and actual wrist-to-MCP3 reach, then carries the remainder along the generated proximal direction.
 * @evidence contracts/common.md#clear-and-simple-design One point calculation keeps the independent public crease outside the bone/web ratio definitions.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no skin path or flexed wrist-to-crease Euclidean distance as the straight measuring input.
 * @evidence contracts/common.md#meaningful-documentation States the measuring-to-bind transfer and the offset removed exactly once.
 * @evidence contracts/performance.md#efficient-algorithms Uses fixed-size vector differences, two norms and a scaled addition.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work One local point query coordinates no cross-request or effectful work.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a new tuple and retains no hand or skin reference.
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
    AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(mcp, wrist),
    );
  return AutoMovieEngineSolidVector.add(
    mcp,
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineVector3.normalizeTuple(
        AutoMovieEngineSolidVector.sub(pip, mcp),
      ),
      after,
    ),
  );
}
