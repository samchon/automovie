import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { fitCurve } from "../curve-writing/fitCurve";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassReader } from "./IMassReader";
import { prepareMassInputs } from "./prepareMassInputs";
import type { prepareMassReaders } from "./prepareMassReaders";

/**
 * Write how a common mass lies over the root that it leads, as the joints of the movement so far
 * place it.
 *
 * An arm or a leg that is raised brings the centre up within the body. The root then stays at its
 * height and the centre rises, so the legs do not bend for it.
 */
export function riseMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body }: Pick<IMassGroup, "body">,
  { bodies, interval }: IMassGroup.IPhase,
  massOf: ReturnType<typeof prepareMassReaders>,
  inputs: ReturnType<typeof prepareMassInputs> = prepareMassInputs(timed, pieces),
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { passes, staging } = timed;
  const read: IMassReader<IMassReader.IMoved> = (massOf.moved ?? massOf)(bodies);
  return fitCurve({
    kind: "place",
    seconds: secondsWithin(
      interval,
      bendsOf(staging, inputs.byBody(), bodies, body, interval),
    ),
    read: (second, side) => {
      const found: ReturnType<typeof read> = read(second, side);
      if (!found.success) return found;
      const { pose, mass } = found.value;
      const { root, velocity } = pose.bodies.find((one) => one.body === body)!;
      const [place, rate] = [
        AutoMovieGeometryVector3.subtract(mass.centre, root.position),
        AutoMovieGeometryVector3.subtract(mass.velocity, velocity!.linear),
      ];
      return {
        success: true,
        value: {
          values: Float64Array.of(place.x, place.y, place.z),
          rates: Float64Array.of(rate.x, rate.y, rate.z),
        },
      };
    },
    tolerance: staging.staging.tolerance.distance,
    name: "The place of a mass over its root",
    tell: passes.tell,
  });
}
