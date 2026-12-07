import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";

/** The rigid tail of a neutral model: its bar's lower end and its radius. */
export function tailEquineBankArchetype(parts: readonly IAutoMovieModelPart[]): AutoMovieArchetypeEquineBank.ITail {
  const bar: IAutoMovieModelPart | undefined = parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === "tail",
  );
  const geometry: IAutoMovieModelPart["geometry"] | undefined = bar?.geometry;
  if (
    bar?.transform === undefined ||
    bar.transform === null ||
    geometry?.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new RangeError("A bank slide needs the model's tail bar");
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bar.transform.rotation,
    { x: 0, y: geometry.shape.height / 2, z: 0 },
  );
  const top: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bar.transform.translation,
    half,
  );
  const bottom: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    bar.transform.translation,
    half,
  );
  return {
    end: top.y < bottom.y ? top : bottom,
    radius: geometry.shape.radius,
  };
}
