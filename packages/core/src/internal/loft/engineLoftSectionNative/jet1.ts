import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieViewChain,
  IAutoMovieViewConic,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { AutoMovieCoreConicFieldJet } from "../../../geometry/AutoMovieCoreConicFieldJet";
import { AutoMovieCoreConicPreparation } from "../../../geometry/AutoMovieCoreConicPreparation";
import { AutoMovieCoreViewSectionField } from "../../../geometry/AutoMovieCoreViewSectionField";
import { AutoMovieCoreViewSectionReading } from "../../../geometry/AutoMovieCoreViewSectionReading";
import type { IChainReading1 } from "../../conic/engineViewChain/IChainReading1";
import { jet1 as chainJet1 } from "../../conic/engineViewChain/jet1";
import { evaluate1 } from "../../conic/engineViewSectionReading/evaluate1";
import { evaluate1Conic } from "../../conic/engineViewSectionReading/evaluate1Conic";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { Direction } from "./Direction";
import type { ISectionJet1 } from "./ISectionJet1";
import { controls } from "./controls";
import { declares } from "./declares";
import { lists } from "./lists";
import { locate } from "./locate";
import { towards } from "./towards";
import { direction } from "./types/direction";

function cartesianJet1(
  at: Direction,
  r0: number,
  rS: number,
  rPhi: number,
): ISectionJet1 {
  return {
    p: [...at.p],
    s: [rS * at.radial[0], rS * at.radial[1]],
    t: [
      rPhi * at.radial[0] + r0 * at.turn[0],
      rPhi * at.radial[1] + r0 * at.turn[1],
    ],
  };
}

/**
 * Prepare a native section's first-order (`D1`) jet reader `(p, s, t)`.
 *
 * On four-quarter conic sections (`!declares(inputs)`), evaluates `[r, r_s,
 * r_phi]` via scalar `evaluate1` without allocating 6-element AD jets or
 * computing second-order derivatives.
 */
export function jet1(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<ISectionJet1>,
  IAutoMovieGeometryError,
  null
> {
  if (declares(inputs)) {
    const split: IAutoMovieResult<
      (readonly (readonly IAutoMovieViewSectionField.IStationJet[])[])[] | undefined,
      IAutoMovieGeometryError,
      null
    > = lists<readonly IAutoMovieViewSectionField.IStationJet[]>(
      inputs.splits,
      inputs.pieces,
    );
    if (!split.success)
      return mapGeometryFailureReason(
        split,
        (reason: string): string => `Native split-quarter chain: ${reason}`,
      );
    const controlled: IAutoMovieResult<
      IAutoMovieViewChain.IFieldInput,
      IAutoMovieGeometryError,
      null
    > = controls(inputs.extents, inputs.shoulders, inputs.touch, split.value);
    if (!controlled.success)
      return mapGeometryFailureReason(
        controlled,
        (reason: string): string => `Native split-quarter chain: ${reason}`,
      );
    const read: ReturnType<typeof chainJet1> = chainJet1(controlled.value);
    if (!read.success)
      return mapGeometryFailureReason(
        read,
        (reason: string): string => `Native split-quarter chain: ${reason}`,
      );
    const readChain1: (phi: number) => IChainReading1 | null = read.value;
    return {
      ...read,
      value(
        phi: number,
      ): IAutoMovieResult<ISectionJet1, IAutoMovieGeometryError, null> {
        const at: IChainReading1 | null = readChain1(phi);
        if (at === null)
          return refuseGeometry(
            "surface",
            "The split-quarter chain has no admitted phase reading.",
            { path: "$input.phase", value: phi },
          );
        const axis: IAutoMovieResult<Direction, IAutoMovieGeometryError, null> =
          towards(at.point);
        if (!axis.success) return axis;
        const radial: readonly [number, number, number] = at.radial;
        return {
          ...axis,
          value: cartesianJet1(axis.value, radial[0], radial[1], radial[2]),
        };
      },
    };
  }
  const extents: readonly IAutoMovieViewSectionField.IStationJet[] =
    inputs.extents;
  const shoulders: readonly IAutoMovieViewSectionField.IStationJet[] =
    inputs.shoulders;
  const validShape: boolean =
    extents.length === 4 &&
    shoulders.length === 4 &&
    extents[0]![0] > 0 &&
    extents[1]![0] > 0 &&
    extents[2]![0] > 0 &&
    extents[3]![0] > 0 &&
    shoulders[0]![0] > 0 &&
    shoulders[0]![0] < 1 &&
    shoulders[1]![0] > 0 &&
    shoulders[1]![0] < 1 &&
    shoulders[2]![0] > 0 &&
    shoulders[2]![0] < 1 &&
    shoulders[3]![0] > 0 &&
    shoulders[3]![0] < 1;
  if (!validShape) {
    const failed: IAutoMovieViewSectionField.IPreparation =
      AutoMovieCoreViewSectionField.prepare(extents, shoulders);
    if (!failed.success)
      return mapGeometryFailureReason(
        failed,
        (reason: string): string => `Native physical source2: ${reason}`,
      );
  }
  const e0: readonly [number, number, number, number] = [
    extents[0]![0],
    extents[1]![0],
    extents[2]![0],
    extents[3]![0],
  ];
  const r0: readonly [number, number, number, number] = [
    shoulders[0]![0],
    shoulders[1]![0],
    shoulders[2]![0],
    shoulders[3]![0],
  ];
  const curvatures: [number, number, number, number] =
    AutoMovieCoreConicPreparation.curvatures(
      AutoMovieCoreConicFieldJet.NUMBER,
      e0,
      r0,
    );
  const geometry: IAutoMovieViewConic.ICurve =
    AutoMovieCoreConicPreparation.geometry(
      AutoMovieCoreConicFieldJet.NUMBER,
      e0,
      r0,
      curvatures,
    );
  if (geometry.failure !== null)
    return refuseGeometry(
      "surface",
      `Native physical source2: ${geometry.failure}`,
    );

  // Lazily construct full AD preparation only if a ray lands on a non-conic
  // G2 Hermite patch; pure conic rays skip all 6-element AD setup and evaluation.
  let lazyFull: IAutoMovieViewSectionField.IPrepared | null = null;
  let verified: boolean = false;
  return {
    success: true,
    value(
      phi: number,
    ): IAutoMovieResult<ISectionJet1, IAutoMovieGeometryError, null> {
      const ray: IAutoMovieResult<
        IAutoMovieViewConic.IRay,
        IAutoMovieGeometryError,
        null
      > = locate(geometry, phi);
      if (!ray.success) return ray;
      let radial: ReturnType<typeof evaluate1>;
      if (ray.value.kind === "conic") {
        radial = evaluate1Conic(extents, shoulders, ray.value);
      } else {
        if (lazyFull === null) {
          const prepared: IAutoMovieViewSectionField.IPreparation =
            AutoMovieCoreViewSectionField.prepare(extents, shoulders);
          if (!prepared.success)
            return mapGeometryFailureReason(
              prepared,
              (reason: string): string => `Native physical source2: ${reason}`,
            );
          lazyFull = prepared.value;
        }
        const fault: string | null = verified
          ? null
          : AutoMovieCoreViewSectionReading.validate(lazyFull);
        if (fault !== null)
          return refuseGeometry("surface", `Native physical source2: ${fault}`);
        verified = true;
        radial = evaluate1(lazyFull, ray.value);
      }
      if (!radial.success)
        return mapGeometryFailureReason(
          radial,
          (reason: string): string => `Native physical source2: ${reason}`,
        );
      const axis: IAutoMovieResult<Direction, IAutoMovieGeometryError, null> =
        direction(ray.value);
      if (!axis.success) return axis;
      const r: readonly [number, number, number] = radial.value;
      return {
        ...radial,
        value: cartesianJet1(axis.value, r[0], r[1], r[2]),
      };
    },
  };
}
