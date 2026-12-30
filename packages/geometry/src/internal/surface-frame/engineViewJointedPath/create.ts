import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { writeSineCosine } from "../../binary64/binary64Operations/writeSineCosine";
import { composeCurvature } from "../../curve/engineViewParameter/composeCurvature";
import { prepareFirstAtOrAfter } from "../../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
import { smootherstepAcceleration } from "../../unit-step/smootherstepAcceleration";
import { smootherstepRate } from "../../unit-step/smootherstepRate";
import { rotateWithSineCosine } from "../../vectors/tuple3/rotateWithSineCosine";
import type { ISample } from "./ISample";
import { integrate } from "./integrate";

const smoothstep: (ratio: number) => number = prepareMinimumJerk().share;

/** Evaluate an admitted path from its first origin, tangent and chart axis. */
export function create(
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  first: AutoMovieVector3Tuple,
  turns: readonly IAutoMovieViewJointedPath.ITurn[],
): IAutoMovieViewAxis.IAxis {
  const origin0: AutoMovieVector3Tuple = [origin[0], origin[1], origin[2]];
  const direction0: AutoMovieVector3Tuple = [
    direction[0],
    direction[1],
    direction[2],
  ];
  const first0: AutoMovieVector3Tuple = [first[0], first[1], first[2]];
  const v0: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    first0,
    direction0,
  );

  const pair: Float64Array = new Float64Array(2);
  const prepared: IPreparedJointedTurn[] = [];
  let point: AutoMovieVector3Tuple = origin0;
  let u: AutoMovieVector3Tuple = first0;
  let tangent: AutoMovieVector3Tuple = direction0;
  let at: number = 0;
  let monotonic: boolean = true;
  let previousEnd: number = -Infinity;
  for (let i: number = 0; i < turns.length; ++i) {
    const raw: IAutoMovieViewJointedPath.ITurn = turns[i]!;
    const turn: IAutoMovieViewJointedPath.ITurn = {
      centre: raw.centre,
      start: raw.start,
      half: raw.half,
      angle: raw.angle,
      axis: [raw.axis[0], raw.axis[1], raw.axis[2]],
      setback: raw.setback,
    };
    const full: number = 2 * turn.half;
    if (turn.start < previousEnd) monotonic = false;
    const startPoint: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      point,
      AutoMovieGeometrySolidVector.scale(tangent, turn.start - at),
    );
    const startU: AutoMovieVector3Tuple = u;
    const startTangent: AutoMovieVector3Tuple = tangent;
    let endPoint: AutoMovieVector3Tuple;
    let endU: AutoMovieVector3Tuple;
    let endTangent: AutoMovieVector3Tuple;
    if (turn.angle > 0) {
      endPoint = AutoMovieGeometrySolidVector.add(
        startPoint,
        integrate(startTangent, turn, full),
      );
      writeSineCosine(turn.angle, pair, 0);
      endU = rotateWithSineCosine(startU, turn.axis, pair[0]!, pair[1]!);
      endTangent = rotateWithSineCosine(
        startTangent, turn.axis, pair[0]!, pair[1]!,
      );
    } else {
      endPoint = AutoMovieGeometrySolidVector.add(
        startPoint,
        AutoMovieGeometrySolidVector.scale(startTangent, full),
      );
      endU = startU;
      endTangent = startTangent;
    }
    const endAt: number = turn.start + full;
    const endV: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
      endU,
      endTangent,
    );
    prepared.push({
      turn,
      full,
      startPoint,
      startU,
      startTangent,
      endAt,
      endPoint,
      endU,
      endTangent,
      endV,
    });
    point = endPoint;
    u = endU;
    tangent = endTangent;
    at = endAt;
    previousEnd = endAt;
  }
  const firstStartAtOrAfter: (station: number) => number =
    prepareFirstAtOrAfter(
      prepared.length,
      (index: number): number => prepared[index]!.turn.start,
    );

  function read(station: number): ISample {
    const count: number = prepared.length;
    if (count === 0)
      return {
        value: {
          origin: AutoMovieGeometrySolidVector.add(
            origin0,
            AutoMovieGeometrySolidVector.scale(direction0, station),
          ),
          u: [first0[0], first0[1], first0[2]],
          v: [v0[0], v0[1], v0[2]],
        },
        tangent: direction0,
        active: undefined,
        offset: 0,
      };

    let matched: number = -1;
    if (monotonic) matched = firstStartAtOrAfter(station) - 1;
    else {
      for (let i: number = 0; i < count; ++i) {
        const entry: IPreparedJointedTurn = prepared[i]!;
        if (station <= entry.turn.start) break;
        matched = i;
        if (station - entry.turn.start < entry.full) break;
      }
    }

    if (matched < 0)
      return {
        value: {
          origin: AutoMovieGeometrySolidVector.add(
            origin0,
            AutoMovieGeometrySolidVector.scale(direction0, station),
          ),
          u: [first0[0], first0[1], first0[2]],
          v: [v0[0], v0[1], v0[2]],
        },
        tangent: direction0,
        active: undefined,
        offset: 0,
      };

    const entry: IPreparedJointedTurn = prepared[matched]!;
    const turn: IAutoMovieViewJointedPath.ITurn = entry.turn;
    const share: number = Math.min(entry.full, station - turn.start);
    if (share < entry.full) {
      if (turn.angle > 0) {
        const atPoint: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
          entry.startPoint,
          integrate(entry.startTangent, turn, share),
        );
        const x: number = share / entry.full;
        const angle: number = turn.angle * smoothstep(x);
        writeSineCosine(angle, pair, 0);
        const curU: AutoMovieVector3Tuple = rotateWithSineCosine(
          entry.startU, turn.axis, pair[0]!, pair[1]!,
        );
        const curTangent: AutoMovieVector3Tuple = rotateWithSineCosine(
          entry.startTangent, turn.axis, pair[0]!, pair[1]!,
        );
        const curV: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
          curU,
          curTangent,
        );
        return {
          value: {
            origin: atPoint,
            u: [curU[0], curU[1], curU[2]],
            v: curV,
          },
          tangent: curTangent,
          active: turn,
          offset: x,
        };
      }
      return {
        value: {
          origin: AutoMovieGeometrySolidVector.add(
            entry.startPoint,
            AutoMovieGeometrySolidVector.scale(entry.startTangent, share),
          ),
          u: [...entry.startU],
          v: [...entry.endV],
        },
        tangent: entry.startTangent,
        active: undefined,
        offset: 0,
      };
    }

    return {
      value: {
        origin: AutoMovieGeometrySolidVector.add(
          entry.endPoint,
          AutoMovieGeometrySolidVector.scale(
            entry.endTangent,
            station - entry.endAt,
          ),
        ),
        u: [entry.endU[0], entry.endU[1], entry.endU[2]],
        v: [entry.endV[0], entry.endV[1], entry.endV[2]],
      },
      tangent: entry.endTangent,
      active: undefined,
      offset: 0,
    };
  }
  return {
    at: (station: number): IAutoMovieLoftSectionFrame => read(station).value,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null => {
      const sample: ISample = read(station);
      const turn: IAutoMovieViewJointedPath.ITurn | undefined = sample.active;
      const first: IAutoMovieLoftSectionFrame = {
        origin: [...sample.tangent], u: [0, 0, 0], v: [0, 0, 0],
      };
      const second: IAutoMovieLoftSectionFrame = {
        origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0],
      };
      if (turn !== undefined) {
        const width: number = 2 * turn.half;
        const angular: number = (turn.angle * smootherstepRate(sample.offset)) / width;
        const rate: number =
          (turn.angle * smootherstepAcceleration(sample.offset)) / width / width;
        // Very narrow turns can overflow either derivative before rotation.
        if (Math.max(Math.abs(angular), Math.abs(rate)) === Infinity) return null;
        second.origin = AutoMovieGeometrySolidVector.scale(
          AutoMovieGeometrySolidVector.cross(turn.axis, sample.tangent),
          angular,
        );
        for (const key of ["u", "v"] as const) {
          const perpendicular: AutoMovieVector3Tuple =
            AutoMovieGeometrySolidVector.cross(turn.axis, sample.value[key]);
          first[key] = AutoMovieGeometrySolidVector.scale(perpendicular, angular);
          // Differentiate the rotation twice before multiplying by angular
          // rates. This avoids crossing an already overflowing velocity.
          const bend: AutoMovieVector3Tuple =
            AutoMovieGeometrySolidVector.cross(turn.axis, perpendicular);
          for (let k: number = 0; k < 3; ++k) {
            const value: number = composeCurvature(bend[k]!, perpendicular[k]!, angular, rate);
            // Check all derivatives before exposing a station jet without a map.
            if (Math.max(Math.abs(value), Math.abs(first[key][k]!), Math.abs(second.origin[k]!)) === Infinity)
              return null;
            second[key][k] = value;
          }
        }
      }
      return AutoMovieGeometryViewAxisJet.parameter(
        { value: sample.value, first, second },
        parameter,
        station,
      );
    },
  };
}

interface IPreparedJointedTurn {
  readonly turn: IAutoMovieViewJointedPath.ITurn;
  readonly full: number;
  readonly startPoint: AutoMovieVector3Tuple;
  readonly startU: AutoMovieVector3Tuple;
  readonly startTangent: AutoMovieVector3Tuple;
  readonly endAt: number;
  readonly endPoint: AutoMovieVector3Tuple;
  readonly endU: AutoMovieVector3Tuple;
  readonly endTangent: AutoMovieVector3Tuple;
  readonly endV: AutoMovieVector3Tuple;
}
