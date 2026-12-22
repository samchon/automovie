import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyLaw,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanCageSurface } from "./IHumanCageSurface";
import type { IHumanCageVertex } from "./IHumanCageVertex";

// Sweep the admitted 2D support, fullness and relief laws directly in
// their original mm frames. No intersection or display mesh is involved.
export function humanCageSurface(
  body: IAutoMovieHumanBodyLaw.IDefinition,
  owner: string,
  cache?: Map<string, IHumanCageSurface>,
): IHumanCageSurface {
  const existing: IHumanCageSurface | undefined = cache?.get(owner);
  if (existing !== undefined) return existing;
  const source: IAutoMovieViewPart | undefined = body.lane.sourceParts.get(owner);
  if (!source) throw new RangeError(`Missing anatomical section source ${owner}`);
  const part: IAutoMovieViewPart = source;
  const raw = body.prepared.rawSources?.get(owner);
  const loft: IAutoMovieViewLoft.IResult = body.head.source.sources.get(owner) === part
    ? body.head.source.definition.loft(owner)
    : (raw?.part === part ? raw.loft : undefined) ?? AutoMovieGeometryViewLoft.create(part);
  if (!loft.surface) throw new RangeError(`Missing regular loft for ${owner}`);
  const surface: IAutoMovieSolidSurface = loft.surface;
  const start: number = part.stations[0]!;
  const end: number = part.stations.at(-1)!;
  function site(name: string): number {
    for (const outline of [part.front.positive, part.front.negative, part.side.positive, part.side.negative]) {
      const mark: IAutoMovieViewPart.IKnot | undefined = outline.knots.find((k) => k.site === name);
      if (mark) return mark.station;
    }
    throw new RangeError(`${owner} lacks the ${name} station`);
  }
  function at(station: number, phase: number): IHumanCageVertex {
    const sample: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> | ReturnType<IAutoMovieSolidSurface["jet"]> =
      surface.point ? surface.point(station, phase) : surface.jet(station, phase);
    if (!sample.success) throw new RangeError(`${owner} at ${station} mm: ${sample.errors[0]!.reason}`);
    const point: AutoMovieVector3Tuple = "p" in sample.value ? sample.value.p : sample.value;
    return { point, owner, station, phase };
  }
  const built: IHumanCageSurface = { part, surface, start, end, site, at };
  cache?.set(owner, built);
  return built;
}
