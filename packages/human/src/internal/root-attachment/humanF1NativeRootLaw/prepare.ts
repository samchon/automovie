import { AutoMovieEngineLoftViewFullSource, AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanF1NativeRoot, IAutoMovieLoftViewFullSource, IAutoMovieViewAxis, IAutoMovieViewPart } from "@automovie/interface";
import { prepareHumanF1RootControls } from "../AutoMovieHumanF1NativeRootControl";
import type { IHumanF1RootAffine } from "../AutoMovieHumanF1NativeRootControl";
import { resolveHumanF1NativeRoot } from "../AutoMovieHumanF1NativeRootResolve";

export function prepare(
  original: IAutoMovieHumanF1NativeRoot.ICalibration,
  parent: IAutoMovieViewPart,
  scale: readonly [number, number],
): IAutoMovieHumanF1NativeRoot.IPrepared {
  if (!scale.every((value: number): boolean => value > 0))
    throw new Error("root caliper factors must be positive");
  const reader: IAutoMovieLoftViewFullSource.IReader =
    AutoMovieEngineLoftViewFullSource.create(parent);
  const anchor: AutoMovieVector3Tuple = original.parent[0]!,
    at: [number, number] = original.charts[0]!;
  const delta: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    reader.point(at[0], at[1]),
    anchor,
  );
  const mapper: IHumanF1RootAffine =
    prepareHumanF1RootControls(
      original.input.basis,
      scale,
      anchor,
    );
  return {
    axis: mapper.axis(original.input.child.axis, delta),
    cutterAxis: (axis: IAutoMovieViewAxis.IAxis): IAutoMovieViewAxis.IAxis =>
      mapper.axis(axis, delta),
    resolve: (candidate, placement): IAutoMovieHumanF1NativeRoot.IRootSpec =>
      resolveHumanF1NativeRoot({
        original,
        parent: placement?.parent ?? parent,
        scale,
        reader: placement === undefined
          ? reader
          : AutoMovieEngineLoftViewFullSource.create(placement.parent),
        candidate,
        placement,
      }),
  };
}
