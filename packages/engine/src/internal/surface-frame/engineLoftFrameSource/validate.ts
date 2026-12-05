import type { IAutoMovieLoftChain, IAutoMovieLoftFrameSource, IAutoMovieLoftSectionFrame } from "@automovie/interface";

/** Validate a present retained source without changing its meaning. */
export function validate(layer: IAutoMovieLoftChain.ILayer): void {
  const source: IAutoMovieLoftFrameSource.ISource | undefined =
    layer.frameSource;
  if (source === undefined) return;
  const derivatives: boolean =
    source.jet === null
      ? layer.frameSlopes === undefined && layer.frameCurvatures === undefined
      : same(layer.frameSlopes, source.jet.first) &&
        same(layer.frameCurvatures, source.jet.second);
  if (
    source.axis.jet === undefined ||
    source.station !== layer.y ||
    !same(layer.frame, source.frame) ||
    !derivatives
  )
    throw new Error(
      `Retained frame source at station ${layer.y} is missing or differs from its layer data`,
    );
}

/**
 * Whether copied layer data are exactly equal.
 *
 * An absent source jet differs from a supplied one.
 */
function same(
  frame: IAutoMovieLoftSectionFrame | undefined,
  snapshot: IAutoMovieLoftSectionFrame,
): boolean {
  return (
    frame !== undefined &&
    frame.origin.every(
      (value: number, i: number): boolean => value === snapshot.origin[i],
    ) &&
    frame.u.every(
      (value: number, i: number): boolean => value === snapshot.u[i],
    ) &&
    frame.v.every(
      (value: number, i: number): boolean => value === snapshot.v[i],
    )
  );
}
