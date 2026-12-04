import { AutoMovieEngineVector3 } from "@automovie/engine";
import * as QuadrupedAttachments from "../../quadruped-equipment/QuadrupedAttachments";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

/** The barrel of a rest rig. */
export function barrelQuadrupedBodyArchetype(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "back" | "trunk" | "barrel" | "quarters">,
): AutoMovieArchetypeQuadrupedBody.IBarrel {
  const parents: Readonly<
    Record<QuadrupedAttachments.Parent, QuadrupedAttachments.IBarrel>
  > = QuadrupedAttachments.solids(rig);
  function part(solid: QuadrupedAttachments.IBarrel): AutoMovieArchetypeQuadrupedBody.IBarrelPart {
    return {
      section: { ...rig.barrel },
      length: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(solid.to, solid.from),
      ),
    };
  }
  return {
    trunk: part(parents.trunk),
    hindquarters: part(parents.hindquarters),
  };
}
