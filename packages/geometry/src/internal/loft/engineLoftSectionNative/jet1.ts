import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { AutoMovieGeometryViewSectionField } from "../../../geometry/surface/AutoMovieGeometryViewSectionField";
import { AutoMovieGeometryViewSectionReading } from "../../../geometry/surface/AutoMovieGeometryViewSectionReading";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { buildNumberConicGeometry } from "../../conic/engineConicPreparation/buildNumberConicGeometry";
import type { IChainFieldInput1 } from "../../conic/engineViewChain/IChainFieldInput1";
import { jet1Into as chainJet1Into } from "../../conic/engineViewChain/jet1Into";
import type { IPreparedConicJet1 } from "../../conic/engineViewSectionReading/IPreparedConicJet1";
import { evaluate1 } from "../../conic/engineViewSectionReading/evaluate1";
import { evaluate1ConicDirect } from "../../conic/engineViewSectionReading/evaluate1ConicDirect";
import { evaluate1ConicPrepared } from "../../conic/engineViewSectionReading/evaluate1ConicPrepared";
import { prepare1Conic } from "../../conic/engineViewSectionReading/prepare1Conic";
import type { Direction } from "./Direction";
import type { ISectionJet1 } from "./ISectionJet1";
import { controls1 } from "./controls1";
import { locate } from "./locate";
import { direction } from "./types/direction";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const declares = AutoMovieGeometryLoftSectionNativeOperations.declares;
const lists = AutoMovieGeometryLoftSectionNativeOperations.lists;

/**
 * Prepare a native section's first-order (`D1`) jet reader `(p, s, t)`.
 *
 * On four-quarter conic sections (`!declares(inputs)`), evaluates `[r, r_s,
 * r_phi]` via scalar `evaluate1ConicDirect` on the first phase read (zero
 * typed-array allocations for single-phase Newton probes) and lazily builds
 * `prepare1Conic` for multi-phase station rings.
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
      readonly (readonly (readonly IAutoMovieViewSectionField.IStationJet[])[])[] | undefined,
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
      IChainFieldInput1,
      IAutoMovieGeometryError,
      null
    > = controls1(inputs.extents, inputs.shoulders, inputs.touch, split.value);
    if (!controlled.success)
      return mapGeometryFailureReason(
        controlled,
        (reason: string): string => `Native split-quarter chain: ${reason}`,
      );
    const read: ReturnType<typeof chainJet1Into> = chainJet1Into(
      controlled.value,
    );
    if (!read.success)
      return mapGeometryFailureReason(
        read,
        (reason: string): string => `Native split-quarter chain: ${reason}`,
      );
    const readInto: (phi: number, out: Float64Array, offset: number) => boolean =
      read.value;
    const scratch: Float64Array = new Float64Array(5);
    return {
      ...read,
      value(
        phi: number,
      ): IAutoMovieResult<ISectionJet1, IAutoMovieGeometryError, null> {
        if (!readInto(phi, scratch, 0))
          return refuseGeometry(
            "surface",
            "The split-quarter chain has no admitted phase reading.",
            { path: "$input.phase", value: phi },
          );
        const px: number = scratch[0]!;
        const py: number = scratch[1]!;
        const size: number = hypotBinary64(px, py);
        if (size <= 0)
          return refuseGeometry(
            "surface",
            "The native primal point has no positive norm.",
            { path: "$input.point", value: [px, py] },
          );
        const rx: number = px / size;
        const ry: number = py / size;
        const tx: number = -ry;
        const ty: number = rx;
        const r0: number = scratch[2]!;
        const rS: number = scratch[3]!;
        const rPhi: number = scratch[4]!;
        return {
          success: true,
          value: {
            p: [px, py],
            s: [rS * rx, rS * ry],
            t: [rPhi * rx + r0 * tx, rPhi * ry + r0 * ty],
          },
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
      AutoMovieGeometryViewSectionField.prepare(extents, shoulders);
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
  const { geometry } = buildNumberConicGeometry(e0, r0);
  if (geometry.failure !== null)
    return refuseGeometry(
      "surface",
      `Native physical source2: ${geometry.failure}`,
    );

  // Evaluate the first phase read directly on stack locals without allocating
  // the 8-slot typed-array table; build prepare1Conic lazily if this station
  // is sampled at multiple phases (such as grid tessellation rings).
  let conicReads: number = 0;
  let preparedConic: IPreparedConicJet1 | null = null;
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
        if (preparedConic !== null) {
          radial = evaluate1ConicPrepared(preparedConic, ray.value);
        } else if (conicReads === 0) {
          conicReads = 1;
          radial = evaluate1ConicDirect(extents, shoulders, ray.value);
        } else {
          preparedConic = prepare1Conic(extents, shoulders);
          radial = evaluate1ConicPrepared(preparedConic, ray.value);
        }
      } else {
        if (lazyFull === null) {
          const prepared: IAutoMovieViewSectionField.IPreparation =
            AutoMovieGeometryViewSectionField.prepare(extents, shoulders);
          if (!prepared.success)
            return mapGeometryFailureReason(
              prepared,
              (reason: string): string => `Native physical source2: ${reason}`,
            );
          lazyFull = prepared.value;
        }
        const fault: string | null = verified
          ? null
          : AutoMovieGeometryViewSectionReading.validate(lazyFull);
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
