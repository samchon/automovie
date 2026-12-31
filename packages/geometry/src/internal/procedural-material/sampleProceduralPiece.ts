import type { IAutoMovieSampleProceduralSurface } from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "../../material/AutoMovieGeometryMaterial";
import { proceduralKey } from "./proceduralKey";
import { samplePoint } from "./samplePoint";
import { surfaceSample } from "./surfaceSample";

/** Share one piece mapping over all requested probes. */
export function sampleProceduralPiece(
  surface: IAutoMovieSampleProceduralSurface.IPieceSurface,
  points: readonly AutoMovieGeometryMaterial.IPiecePoint[],
): IAutoMovieSampleProceduralSurface.IResult[] {
  if (points.length === 0) return [];
  let mapPoint: ReturnType<typeof samplePoint> | undefined;
  const seed: number = surface.seed;
  // A skipped branch or an integral noise sample needs no stream words.
  let streams: Map<number, [number, number, number]> | undefined;
  function stream(layer: number): readonly [number, number, number] {
    streams ??= new Map();
    const word: number = layer >>> 0;
    let key: [number, number, number] | undefined = streams.get(word);
    if (key === undefined) {
      key = proceduralKey(seed, word);
      streams.set(word, key);
    }
    return key;
  }
  const source: number | typeof stream = points.length === 1 ? seed : stream;
  let fixed: IAutoMovieSampleProceduralSurface.IResult | undefined;
  return points.map((point): IAutoMovieSampleProceduralSurface.IResult => {
    if (fixed !== undefined) return { ...fixed, color: { ...fixed.color } };
    const sample: IAutoMovieSampleProceduralSurface.IResult = surfaceSample(
      surface,
      () => {
        mapPoint ??= samplePoint(surface);
        return mapPoint(point);
      },
      source,
    );
    // If no branch read the first position, no position can change either
    // the chosen branches or their result for this surface.
    if (mapPoint === undefined) fixed = sample;
    return sample;
  });
}
