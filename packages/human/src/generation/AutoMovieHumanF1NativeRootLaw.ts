import {
  AutoMovieEngineConstructionPortCurve,
  AutoMovieEngineLoftViewFullSource,
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitBand,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanF1NativeRootControl } from "../internal/root-attachment/AutoMovieHumanF1NativeRootControl";
import { AutoMovieHumanF1NativeRootLevel } from "../internal/root-attachment/AutoMovieHumanF1NativeRootLevel";
import { AutoMovieHumanF1NativeRootResolve } from "../internal/root-attachment/AutoMovieHumanF1NativeRootResolve";

/** Qualified shared-original root construction; every native entry consumes this same coordinated law. */
export namespace AutoMovieHumanF1NativeRootLaw {
  /** Original source controls and exact existing operator correspondence, prepared once without lofting. */
  export function calibrate(
    input: IAutoMovieHumanF1NativeRoot.IOriginal,
  ): IAutoMovieHumanF1NativeRoot.ICalibration {
    if (input.count < 4 || input.rails.length === 0)
      throw new Error(
        "complete original root clock/rail required: " + input.name,
      );
    const parentReader: IAutoMovieLoftViewFullSource.IReader =
      AutoMovieEngineLoftViewFullSource.create(input.parent);
    const childReader: IAutoMovieLoftViewFullSource.IReader =
      AutoMovieEngineLoftViewFullSource.create(input.child);
    const charts: [number, number][] =
      AutoMovieEngineConstructionPortCurve.chart(
        input.loop,
        input.count,
      ).addresses;
    const parent: AutoMovieVector3Tuple[] = charts.map(
      ([s, t]: [number, number]): AutoMovieVector3Tuple =>
        parentReader.point(s, t),
    );
    const childRail: (phase: number) => number =
      input.rails.length === 1
        ? (): number => input.rails[0]!
        : AutoMovieEngineNaturalSpline.periodic([...input.rails]);
    const side: IAutoMovieConstructionSplitBand.ISide = {
      surface: surface(input.child.name, childReader),
      station: input.rails[0]!,
      into: 1,
      along: childRail,
    };
    const phasesResult = AutoMovieEngineConstructionPortCurve.correspondence(
      side,
      parent,
      input.correspondence,
    );
    if (!phasesResult.success)
      throw new Error(input.name + ": original " + phasesResult.reason);
    const phases: number[] = phasesResult.value;
    const child: AutoMovieVector3Tuple[] = phases.map(
      (phase: number): AutoMovieVector3Tuple =>
        childReader.point(childRail(phase), phase),
    );
    const level: IAutoMovieHumanF1NativeRoot.ILevelOriginal =
      AutoMovieHumanF1NativeRootLevel.original(
        input,
        parentReader,
        charts,
        parent,
      );
    return {
      input,
      charts,
      parent,
      child,
      childPhases: phases,
      childRail,
      level,
    };
  }

  /** One range-independent path followed by one actual native root-control resolution. */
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
    const mapper: AutoMovieHumanF1NativeRootControl.IAffine =
      AutoMovieHumanF1NativeRootControl.create(
        original.input.basis,
        scale,
        anchor,
      );
    return {
      axis: mapper.axis(original.input.child.axis, delta),
      cutterAxis: (axis: IAutoMovieViewAxis.IAxis): IAutoMovieViewAxis.IAxis =>
        mapper.axis(axis, delta),
      resolve: (candidate, placement): IAutoMovieHumanF1NativeRoot.IRootSpec =>
        AutoMovieHumanF1NativeRootResolve.resolve({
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

  const turn: number = 2 * Math.PI;

  /*
   * Direct complete native source adapter used only by the existing original clock calculation.
   */
  function surface(
    name: string,
    reader: IAutoMovieLoftViewFullSource.IReader,
  ): IAutoMovieSolidSurface {
    return {
      name,
      period: turn,
      orientation: 1,
      domain: [...reader.domain],
      point: reader.point,
      jet: reader.jet,
    };
  }
}
