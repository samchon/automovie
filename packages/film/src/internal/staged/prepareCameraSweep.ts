import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsBallSweep } from "@automovie/physics";

import type { ICameraLinks } from "./ICameraLinks";
import { placeCameraLinks } from "./placeCameraLinks";

/**
 * Prepare to move a ball of the camera along straight lines past the bodies of one
 * instant and past all that stands still. The bodies are placed once for all lines,
 * and swept-ball advancement and loose-part distance are delegated to `@automovie/physics`.
 *
 * @returns A function that gives the first thing in the way of a line, by its id.
 */
export function prepareCameraSweep(
  links: ICameraLinks,
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
): (line: ILine) => IAutoMovieCompilerFilm.ISweep {
  const { slack } = links;
  const places: Float64Array = new Float64Array(7 * links.count);
  placeCameraLinks(links, bodies, places);
  const solids: AutoMoviePhysicsBallSweep.ISolidObstacle[] = links.solids.map(
    ({ id, of }): AutoMoviePhysicsBallSweep.ISolidObstacle =>
      typeof of === "number"
        ? { id, body: of, active: bodies[of]!.type === "present" }
        : { id, bounds: of },
  );
  const loose: AutoMoviePhysicsBallSweep.ILooseObstacle[] = [];
  for (const { id, of, part, radius, corners, cells: own } of links.loose) {
    const body: IAutoMovieStagedSampleBody = bodies[of]!;
    const points: Float32Array | undefined =
      body.type === "present" ? body.loose[part] : undefined;
    if (body.type === "absent" || !points) continue;
    loose.push({
      id,
      body: of,
      corners,
      radius,
      points,
      cells: body.cells[part] ?? own,
    });
  }
  const sweep: AutoMoviePhysicsBallSweep.Reader =
    AutoMoviePhysicsBallSweep.prepare({
      slack,
      distances: links.distances,
      places,
      solids,
      loose,
    });
  return ({ from, to, ball, excluded, allowed }) => {
    const { link, pair } = links[ball];
    return sweep({
      from,
      to,
      probe: {
        link,
        pairOffset: pair,
        radius: slack + (ball === "camera" ? links.radius : 0),
      },
      ...(excluded ? { excluded } : {}),
      ...(allowed ? { allowed } : {}),
      ignoreEndTouch: ball === "sight",
    });
  };
}

/** A straight line on which a ball moves. */
interface ILine {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  /** Which ball of the links moves: the camera's own or a line of sight. */
  readonly ball: "camera" | "sight";
  /** Numbers of the bodies that do not count. Absent, all count. */
  readonly excluded?: ReadonlySet<number>;
  /** Ids of the solids and loose parts that may stand in the way. Absent, none. */
  readonly allowed?: ReadonlySet<string>;
}
