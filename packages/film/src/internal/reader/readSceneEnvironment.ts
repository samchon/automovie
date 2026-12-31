import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IStages } from "../staged/IStages";

/** Bind pictures and event readings to the same scoped environment, including part spaces. */
export function readSceneEnvironment(
  request: IAutoMovieCompilerRequest,
  stages: IStages,
  environment: NonNullable<IBinding["environment"]>,
): IStages.Declaration {
  function detachEnvironmentData(
    input: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>,
  ): IAutoMovieEnvironmentDeclaration;
  function detachEnvironmentData(input: unknown): unknown {
    return AutoMovieGeometryPlainContentOperations.copyPlainContent(input);
  }
  return stages.declaration(environment, () => request.run<IAutoMovieEnvironmentDeclaration | null, never>({}, (ctx) => {
    const node = ctx.member("environment", environment.id, environment.scope);
    const entries = node?.field("entries")?.value;
    if (!node || !entries) return { success: true as const, value: null };
    const axes = node.field("axes")?.value;
    const choices = node.field("choices")?.value;
    const northBearingDeg = node.field("northBearingDeg")?.value;
    const couplings = node.field("couplings")?.value;
    const lightSets = node.field("lightSets")?.value;
    const seed = node.field("seed")?.value;
    const frame = node.field("frame")?.value;
    const space = node.field("space")?.value;
    const openings = node.field("openings")?.value;
    const links = node.field("links")?.value;
    const controlLimits = node.field("controlLimits")?.value;
    const sights = node.field("sights")?.value;
    const data: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration> = {
      type: "environment",
      id: node.id,
      entries,
      ...(axes ? { axes } : {}),
      ...(choices ? { choices } : {}),
      ...(northBearingDeg !== undefined ? { northBearingDeg } : {}),
      ...(couplings ? { couplings } : {}),
      ...(lightSets ? { lightSets } : {}),
      ...(seed !== undefined ? { seed } : {}),
      ...(frame ? { frame } : {}),
      ...(space ? { space } : {}),
      ...(openings ? { openings } : {}),
      ...(links ? { links } : {}),
      ...(controlLimits ? { controlLimits } : {}),
      ...(sights ? { sights } : {}),
    };
    return { success: true as const, value: detachEnvironmentData(data) };
  }));
}
