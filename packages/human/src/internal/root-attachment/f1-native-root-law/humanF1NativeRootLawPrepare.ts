import { AutoMovieCoreLoftViewFullSource } from "@automovie/core";
import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftViewFullSource,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type {
  IAutoMovieHumanF1NativeRoot,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeRoot";
import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import type { IHumanF1RootAffine } from "../f1-native-root-control/IHumanF1RootAffine";
import { prepareHumanF1RootControls } from "../f1-native-root-control/prepareHumanF1RootControls";
import { resolveHumanF1NativeRoot } from "../f1-native-root-resolve/resolveHumanF1NativeRoot";

/** One range-independent path followed by one actual native root-control resolution. */
export function humanF1NativeRootLawPrepare(
  original: IAutoMovieHumanF1NativeRoot.ICalibration,
  parent: IAutoMovieViewPart,
  scale: readonly [number, number],
): IAutoMovieHumanF1NativeRoot.IPrepared {
  if (!scale.every((value: number): boolean => value > 0))
    throw new Error("root caliper factors must be positive");
  const reader: IAutoMovieLoftViewFullSource.IReader =
    humanCalibratedValue(AutoMovieCoreLoftViewFullSource.create(parent));
  const anchor: AutoMovieVector3Tuple = original.parent[0]!,
    at: [number, number] = original.charts[0]!;
  const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    humanCalibratedValue(reader.point(at[0], at[1])),
    anchor,
  );
  const mapper: IHumanF1RootAffine =
    prepareHumanF1RootControls(original.input.basis, scale, anchor);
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
          : humanCalibratedValue(
              AutoMovieCoreLoftViewFullSource.create(placement.parent),
            ),
        candidate,
        placement,
      }),
  };
}
