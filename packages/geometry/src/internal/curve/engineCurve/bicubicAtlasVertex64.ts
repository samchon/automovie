import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBicubicAtlas64,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import type {
  IAutoMovieBicubicAtlasRegistry64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import type {
  IAutoMovieBicubicAtlasVertex64,
} from "../../../geometry/surface/IAutoMovieBicubicAtlasVertex64";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { scale as scale64 } from "../engineCurveMath64/scale";
import { atlasSampleSide } from "./atlasSampleSide";

/**
 * Create a patch vertex owner.
 *
 * A boundary point has one vertex for each normal fan that meets there, with
 * the normal of the first side of that fan to be emitted. Each allocation reads
 * the live generator chunk.
 */
export function bicubicAtlasVertex64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  prepared: IAutoMovieBicubicAtlasPlan64.IResult,
  registered: IAutoMovieBicubicAtlasRegistry64.IResult,
  p: number,
  patch: IAutoMovieBicubicAtlas64.IPatch,
  phaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[],
  local: Map<string, IAutoMovieBicubicAtlas64.IVertex>,
  cursor: IAutoMovieBicubicAtlasVertex64.ICursor,
  currentChunk: () => IAutoMovieBicubicAtlasTessellation64.IChunk,
  jet: IAutoMovieBicubicAtlasVertex64.Jet,
): (
  sample: IAutoMovieBicubicAtlas64.ISample,
) => IAutoMovieBicubicAtlas64.IVertex {
  const { boundary, fanVertices }: IAutoMovieBicubicAtlasPlan64.IResult =
    prepared;
  const { root, canonicalPoint }: typeof boundary = boundary;
  const { occurrences, summary }: IAutoMovieBicubicAtlasRegistry64.IResult =
    registered;
  function vertex(
    sample: IAutoMovieBicubicAtlas64.ISample,
  ): IAutoMovieBicubicAtlas64.IVertex {
    const chunk: IAutoMovieBicubicAtlasTessellation64.IChunk = currentChunk();
    const { u, v }: IAutoMovieBicubicAtlas64.ISample = sample;
    const key: string = `${u}:${v}:${sample.phase?.key ?? "interior"}`,
      previous: IAutoMovieBicubicAtlas64.IVertex | undefined = local.get(key);
    if (previous) return previous;
    const side: number = sample.side ?? atlasSampleSide(occurrences[p]!, u, v);
    const binding:
      | IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
      | undefined = side < 0 ? undefined : occurrences[p]![side]!.binding;
    const phase: IAutoMovieCanonicalBoundaryPhase64 | undefined =
      binding &&
      (sample.phase ?? phaseMaps[side]!.get(side % 2 === 0 ? u : v)?.[0]);
    if (
      binding &&
      (!phase || AutoMovieGeometryMath.overflowsBinary64(phase.value))
    )
      throw new Error(
        "canonical edge phase is not representable in this chart",
      );
    const identity: string =
      binding && phase
        ? root(`authority:${binding.authority}:${phase.key}`)
        : `patch:${patch.id}:u:${u}:v:${v}`;
    const fans: Map<string, IAutoMovieBicubicAtlas64.IVertex> | undefined =
      binding && (fanVertices.get(identity) ?? new Map());
    const shared: IAutoMovieBicubicAtlas64.IVertex | undefined =
      binding && fans?.get(binding.normalFan);
    if (shared) {
      local.set(key, shared);
      return shared;
    }
    const value: ReturnType<typeof jet> = jet(p, u, v);
    const position: AutoMovieVector3Tuple =
      binding && phase
        ? canonicalPoint(binding.authority, phase)
        : value.position;
    // Evaluating finite controls can overflow binary64.
    if (position.some(AutoMovieGeometryMath.overflowsBinary64))
      throw new Error("overflowed generated position");
    if (cursor.nextIndex + 1 > Number.MAX_SAFE_INTEGER)
      throw new Error("resource-unprocessed: global vertex index exhausted");
    const result: IAutoMovieBicubicAtlas64.IVertex = {
      index: cursor.nextIndex++,
      position: scale64(position, 0.001),
    };
    chunk.positions.push(...result.position);
    chunk.normals.push(...value.normal);
    chunk.physicalVertexIds.push(`${input.topologyDomain}:${identity}`);
    chunk.counts.vertices++;
    summary.vertices++;
    if (!value.regular) chunk.counts.unresolvedVertexNormals++;
    local.set(key, result);
    if (binding && fans)
      fanVertices.set(identity, fans.set(binding.normalFan, result));
    return result;
  }

  return vertex;
}
