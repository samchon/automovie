import { AutoMovieEngineMath, AutoMovieEngineSolidVector } from "@automovie/engine";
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
  const lateral: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    AutoMovieEngineSolidVector.scale(line.lateral, c),
    AutoMovieEngineSolidVector.scale(line.back, s),
  );
  const back: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    AutoMovieEngineSolidVector.scale(line.back, c),
    AutoMovieEngineSolidVector.scale(line.lateral, s),
  );

  return {
    origin: line.origin,
    u: AutoMovieEngineSolidVector.add(
      [0, Math.cos(theta), 0],
      AutoMovieEngineSolidVector.scale(back, -Math.sin(theta)),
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
      : 2 * w * (AutoMovieEngineMath.pow(x, 6) - 3 * AutoMovieEngineMath.pow(x, 5) + 2.5 * AutoMovieEngineMath.pow(x, 4)) +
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
