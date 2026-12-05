import type { AutoMovieVector3Tuple, IAutoMovieConstructionOutlineParameter, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet, IAutoMovieViewJointedPath } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineViewAxisJet } from "../../../geometry/AutoMovieEngineViewAxisJet";

import { integrate } from "./integrate";
import { smoothstep } from "./smoothstep";

/** Evaluate an admitted path from its first origin, tangent and chart axis. */
export function create(
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  first: AutoMovieVector3Tuple,
  turns: readonly IAutoMovieViewJointedPath.ITurn[],
): IAutoMovieViewAxis.IAxis {
  function read(station: number): ISample {
    let point: AutoMovieVector3Tuple = [...origin];
    let u: AutoMovieVector3Tuple = first;
    let tangent: AutoMovieVector3Tuple = direction;
    let at: number = 0;
    let active: IAutoMovieViewJointedPath.ITurn | undefined;
    let offset: number = 0;
    let inside: boolean = false;
    for (const turn of turns) {
      if (station <= turn.start) break;
      point = AutoMovieEngineSolidVector.add(point, AutoMovieEngineSolidVector.scale(tangent, turn.start - at));
      at = turn.start;
      const share: number = Math.min(2 * turn.half, station - at);
      if (turn.angle > 0) {
        point = AutoMovieEngineSolidVector.add(point, integrate(tangent, turn, share));
        const x: number = share / (2 * turn.half);
        const angle: number = turn.angle * smoothstep(x);
        u = AutoMovieEngineSolidVector.rotate(u, turn.axis, angle);
        tangent = AutoMovieEngineSolidVector.rotate(tangent, turn.axis, angle);
        if (share < 2 * turn.half) {
          inside = true;
          active = turn;
          offset = x;
        }
      } else point = AutoMovieEngineSolidVector.add(point, AutoMovieEngineSolidVector.scale(tangent, share));
      at += share;
      if (share < 2 * turn.half) break;
    }
    const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      u,
      tangent,
    );
    return {
      value: {
        origin: inside
          ? point
          : AutoMovieEngineSolidVector.add(
              point,
              AutoMovieEngineSolidVector.scale(tangent, station - at),
            ),
        u: [...u],
        v,
      },
      tangent,
      active,
      offset,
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
          : (turn.angle * 30 * x * x * (1 - x) * (1 - x)) / (2 * turn.half);
      const angularRate: number =
        turn === undefined
          ? 0
          : (turn.angle * 60 * x * (1 - x) * (1 - 2 * x)) /
            (4 * turn.half * turn.half);
      const axis: AutoMovieVector3Tuple = turn?.axis ?? [0, 0, 0];
      function derivative(
        vector: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple {
        return AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.cross(axis, vector), angular);
      }
      function second(vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.cross(axis, vector), angularRate),
          AutoMovieEngineSolidVector.scale(AutoMovieEngineSolidVector.cross(axis, AutoMovieEngineSolidVector.cross(axis, vector)), angular * angular),
        );
      }
      return AutoMovieEngineViewAxisJet.parameter(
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

/**
 * One value-only path walk; derivative vectors are allocated only by the
 * analytic jet query.
 */
interface ISample {
  /**
   * Actual quadrature-origin frame value.
   */
  value: IAutoMovieLoftSectionFrame;

  /**
   * Analytic unit tangent at that station.
   */
  tangent: AutoMovieVector3Tuple;

  /**
   * Active nonzero turn, absent on a straight run or turn endpoint.
   */
  active: IAutoMovieViewJointedPath.ITurn | undefined;

  /**
   * Unit turn share when active, zero otherwise.
   */
  offset: number;
}
