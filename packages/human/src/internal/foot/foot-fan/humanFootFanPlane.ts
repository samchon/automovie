import { AutoMovieCoreMath, AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootWebLine,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootFanWindow } from "./humanFootFanWindow";

/** The plane at a station. */
export function humanFootFanPlane(
  line: IAutoMovieHumanFootWebLine.IWebLine,
  station: number,
): IAutoMovieLoftSectionFrame {
  const turn: IPlaneTurn = angles(line, station);
  const phi: number = turn.phi;
  const theta: number = turn.theta;
  const c: number = Math.cos(phi);
  const s: number = Math.sin(phi);

  // The turn about the lateral axis, then the yaw about the vertical.
  const lateral: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    AutoMovieCoreSolidVector.scale(line.lateral, c),
    AutoMovieCoreSolidVector.scale(line.back, s),
  );
  const back: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    AutoMovieCoreSolidVector.scale(line.back, c),
    AutoMovieCoreSolidVector.scale(line.lateral, s),
  );

  return {
    origin: line.origin,
    u: AutoMovieCoreSolidVector.add(
      [0, Math.cos(theta), 0],
      AutoMovieCoreSolidVector.scale(back, -Math.sin(theta)),
    ),
    v: lateral,
  };
}

/**
 * The yaw and turn angles at a station.
 */
function angles(
  line: IAutoMovieHumanFootWebLine.IWebLine,
  station: number,
): IAnglesResult {
  const w: number = humanFootFanWindow(line);

  // The integral of the smoothstep's share over the window up to here.
  const x: number = Math.min(
    1,
    Math.max(0, (station - line.square + w) / (2 * w)),
  );
  const turned: number =
    station <= line.square - w
      ? 0
      : 2 * w * (AutoMovieCoreMath.pow(x, 6) - 3 * AutoMovieCoreMath.pow(x, 5) + 2.5 * AutoMovieCoreMath.pow(x, 4)) +
        Math.max(0, station - line.square - w);
  const yawed: number = station - turned;

  return {
    phi: line.yaw * (1 - yawed / line.square),
    theta: turned / line.turnLever,
  };
}

interface IPlaneTurn {
  phi: number;
  theta: number;
}

interface IAnglesResult {
  phi: number;
  theta: number;
}
