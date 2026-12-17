import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";
import { AutoMovieCoreViewAxisJet } from "../../../geometry/surface/AutoMovieCoreViewAxisJet";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
import { smootherstepAcceleration } from "../../unit-step/smootherstepAcceleration";
import { smootherstepRate } from "../../unit-step/smootherstepRate";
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
  const v0: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    first0,
    direction0,
  );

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
    const startPoint: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
      point,
      AutoMovieCoreSolidVector.scale(tangent, turn.start - at),
    );
    const startU: AutoMovieVector3Tuple = u;
    const startTangent: AutoMovieVector3Tuple = tangent;
    let endPoint: AutoMovieVector3Tuple;
    let endU: AutoMovieVector3Tuple;
    let endTangent: AutoMovieVector3Tuple;
    if (turn.angle > 0) {
      endPoint = AutoMovieCoreSolidVector.add(
        startPoint,
        integrate(startTangent, turn, full),
      );
      const x: number = full / full;
      const angle: number = turn.angle * smoothstep(x);
      endU = AutoMovieCoreSolidVector.rotate(startU, turn.axis, angle);
      endTangent = AutoMovieCoreSolidVector.rotate(
        startTangent,
        turn.axis,
        angle,
      );
    } else {
      endPoint = AutoMovieCoreSolidVector.add(
        startPoint,
        AutoMovieCoreSolidVector.scale(startTangent, full),
      );
      endU = startU;
      endTangent = startTangent;
    }
    const endAt: number = turn.start + full;
    const endV: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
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

  function read(station: number): ISample {
    const count: number = prepared.length;
    if (count === 0)
      return {
        value: {
          origin: AutoMovieCoreSolidVector.add(
            origin0,
            AutoMovieCoreSolidVector.scale(direction0, station),
          ),
          u: [first0[0], first0[1], first0[2]],
          v: [v0[0], v0[1], v0[2]],
        },
        tangent: direction0,
        active: undefined,
        offset: 0,
      };

    let matched: number = -1;
    if (monotonic) {
      if (station > prepared[0]!.turn.start) {
        let lo: number = 0;
        let hi: number = count - 1;
        while (lo < hi) {
          const mid: number = (lo + hi + 1) >> 1;
          if (station > prepared[mid]!.turn.start) lo = mid;
          else hi = mid - 1;
        }
        matched = lo;
      }
    } else {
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
          origin: AutoMovieCoreSolidVector.add(
            origin0,
            AutoMovieCoreSolidVector.scale(direction0, station),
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
        // Frame and jet requests often sample the same turn position. Keep
        // the private displacement only, never a frame exposed to the caller.
        if (entry.lastShare !== share || entry.displacement === undefined) {
          entry.displacement = integrate(entry.startTangent, turn, share);
          entry.lastShare = share;
        }
        const atPoint: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
          entry.startPoint,
          entry.displacement,
        );
        const x: number = share / entry.full;
        const angle: number = turn.angle * smoothstep(x);
        const curU: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.rotate(
          entry.startU,
          turn.axis,
          angle,
        );
        const curTangent: AutoMovieVector3Tuple =
          AutoMovieCoreSolidVector.rotate(entry.startTangent, turn.axis, angle);
        const curV: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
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
      const midPoint: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
        entry.startPoint,
        AutoMovieCoreSolidVector.scale(entry.startTangent, share),
      );
      const midAt: number = turn.start + share;
      const curV: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
        entry.startU,
        entry.startTangent,
      );
      return {
        value: {
          origin: AutoMovieCoreSolidVector.add(
            midPoint,
            AutoMovieCoreSolidVector.scale(entry.startTangent, station - midAt),
          ),
          u: [entry.startU[0], entry.startU[1], entry.startU[2]],
          v: curV,
        },
        tangent: entry.startTangent,
        active: undefined,
        offset: 0,
      };
    }

    return {
      value: {
        origin: AutoMovieCoreSolidVector.add(
          entry.endPoint,
          AutoMovieCoreSolidVector.scale(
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
      const x: number = sample.offset;
      const angular: number =
        turn === undefined
          ? 0
          : (turn.angle * smootherstepRate(x)) / (2 * turn.half);
      const angularRate: number =
        turn === undefined
          ? 0
          : (turn.angle * smootherstepAcceleration(x)) /
            (4 * turn.half * turn.half);
      const axis: AutoMovieVector3Tuple = turn?.axis ?? [0, 0, 0];
      function derivative(
        vector: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple {
        return AutoMovieCoreSolidVector.scale(AutoMovieCoreSolidVector.cross(axis, vector), angular);
      }
      function second(vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return AutoMovieCoreSolidVector.add(
          AutoMovieCoreSolidVector.scale(AutoMovieCoreSolidVector.cross(axis, vector), angularRate),
          AutoMovieCoreSolidVector.scale(AutoMovieCoreSolidVector.cross(axis, AutoMovieCoreSolidVector.cross(axis, vector)), angular * angular),
        );
      }
      return AutoMovieCoreViewAxisJet.parameter(
        {
          value: sample.value,
          first: {
            origin: [...sample.tangent],
            u: derivative(sample.value.u),
            v: derivative(sample.value.v),
          },
          second: {
            origin: derivative(sample.tangent),
            u: second(sample.value.u),
            v: second(sample.value.v),
          },
        },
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
  lastShare?: number;
  displacement?: AutoMovieVector3Tuple;
}
