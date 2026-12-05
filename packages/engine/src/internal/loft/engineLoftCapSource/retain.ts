import type { IAutoMovieLoftCapSource, IAutoMovieLoftChain, IAutoMovieLoftSectionSource, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieEngineLoftFrameSource } from "../../../geometry/AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSectionSource } from "../../../geometry/AutoMovieEngineLoftSectionSource";

/**
 * Copy a chain with a retained cap source on each pole.
 *
 * A chain without a native source is returned unchanged. The retained sources
 * are checked once here, and later readers trust them.
 */
export function retain(
  chain: IAutoMovieLoftChain,
  axis: IAutoMovieViewPart["axis"],
): IAutoMovieLoftChain {
  if (chain.nativeSource === undefined) return chain;
  const copy: IAutoMovieLoftChain = { ...chain };
  for (const key of ["pole", "opposite"] as const) {
    const pole: Pole | undefined = chain[key];
    if (pole === undefined) continue;
    const index: number = pole.end === "bottom" ? 0 : chain.layers.length - 1;
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    const station: number =
      chain.nativeSource.data.domain[pole.end === "bottom" ? 0 : 1];
    copy[key] = {
      ...pole,
      source: {
        station,
        adjacent: layer.y,
        axis,
        point: [...pole.point],
        boundary: binding(layer),
        scalar: JSON.stringify(chain.nativeSource.data),
      },
    };
  }
  // The one full check: every reader after this trusts the retained source.
  for (const key of ["pole", "opposite"] as const) {
    const pole: Pole | undefined = copy[key];
    if (pole?.source !== undefined) check(copy, pole);
  }
  return copy;
}

/*
 * A retained original closed end, with legacy absence still permitted.
 */
type Pole = NonNullable<IAutoMovieLoftChain["pole"]>;

/*
 * Exact numeric compatibility/frame/lift binding; source callbacks are
 * separate.
 */
function binding(layer: IAutoMovieLoftChain.ILayer): string {
  return JSON.stringify([
    layer.y,
    layer.coefficients,
    layer.slopes,
    layer.curvatures,
    layer.frame,
    layer.frameSlopes,
    layer.frameCurvatures,
    layer.lift,
    layer.liftSlopes,
    layer.liftCurvatures,
    layer.sectionSource,
  ]);
}

/*
 * The full check of a cap source against its chain's end.
 */
function check(chain: IAutoMovieLoftChain, pole: Pole): void {
  const source: IAutoMovieLoftCapSource.ISource = pole.source!;
  if (source.point.length !== 3)
    throw new Error(
      `The retained original ${pole.end} cap of ${chain.name} is malformed.`,
    );
  const index: number = pole.end === "bottom" ? 0 : chain.layers.length - 1;
  const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
  const native: IAutoMovieLoftSectionSource.ISource | null =
    AutoMovieEngineLoftSectionSource.validate(chain, index, index);
  AutoMovieEngineLoftFrameSource.validate(layer);
  if (
    native === null ||
    source.station !== native.data.domain[pole.end === "bottom" ? 0 : 1] ||
    source.adjacent !== layer.y ||
    !(pole.end === "bottom"
      ? source.station < layer.y
      : source.station > layer.y) ||
    binding(layer) !== source.boundary ||
    JSON.stringify(native.data) !== source.scalar ||
    pole.point.some((x: number, k: number): boolean => x !== source.point[k]) ||
    layer.lift !== undefined
  )
    throw new Error(
      `The retained original ${pole.end} cap of ${chain.name} is stale or unsupported.`,
    );
}
