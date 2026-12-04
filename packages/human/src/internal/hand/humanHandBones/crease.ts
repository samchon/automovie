import { AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanHandJoints } from "../../../generation/AutoMovieHumanHandJoints";

export function crease(
  wrist: AutoMovieVector3Tuple,
  mcp: AutoMovieVector3Tuple,
  pip: AutoMovieVector3Tuple,
  palm: number,
  scale: number,
): AutoMovieVector3Tuple {
  const after: number =
    palm -
    AutoMovieHumanHandJoints.STYLION * scale -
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
