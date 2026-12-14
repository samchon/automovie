import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/AutoMovieCoreSolidVector";
import { AutoMovieCoreViewAxisJet } from "../../../geometry/AutoMovieCoreViewAxisJet";
import { prepareMinimumJerk } from "../../keyframes/motion-sampling/prepareMinimumJerk";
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
      point = AutoMovieCoreSolidVector.add(point, AutoMovieCoreSolidVector.scale(tangent, turn.start - at));
      at = turn.start;
      const share: number = Math.min(2 * turn.half, station - at);
      if (turn.angle > 0) {
        point = AutoMovieCoreSolidVector.add(point, integrate(tangent, turn, share));
        const x: number = share / (2 * turn.half);
        const angle: number = turn.angle * smoothstep(x);
        u = AutoMovieCoreSolidVector.rotate(u, turn.axis, angle);
        tangent = AutoMovieCoreSolidVector.rotate(tangent, turn.axis, angle);
        if (share < 2 * turn.half) {
          inside = true;
          active = turn;
          offset = x;
        }
      } else point = AutoMovieCoreSolidVector.add(point, AutoMovieCoreSolidVector.scale(tangent, share));
      at += share;
      if (share < 2 * turn.half) break;
    }
    const v: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
      u,
      tangent,
    );
    return {
      value: {
        origin: inside
          ? point
          : AutoMovieCoreSolidVector.add(
              point,
              AutoMovieCoreSolidVector.scale(tangent, station - at),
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
