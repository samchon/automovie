import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { chainCurves } from "../curve-writing/chainCurves";
import { joinInstants } from "../curve-writing/joinInstants";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import { fitMassWay } from "./fitMassWay";
import { massOver } from "./massOver";
import { prepareMassInputs } from "./prepareMassInputs";
import { prepareMassReaders } from "./prepareMassReaders";

/** Write the way on which the bodies of a group already move their common mass. */
export function wayOfMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: IMassGroup,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
  inputs: ReturnType<typeof prepareMassInputs> = prepareMassInputs(timed, pieces),
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { staging } = timed;
  const curves: IAutoMovieStagedCurve[] = [];
  for (const { interval, bodies, contacts } of phases) {
    // Whoever bears the mass reads its acceleration from this way.
    const { seconds, read } = joinInstants(
      secondsWithin(interval, bendsOf(staging, inputs.byBody(), bodies, null, interval)),
      massOver(timed, pieces, bodies, massOf),
    );
    const curve: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitMassWay({
      seconds,
      read,
      contacts,
      gravity: staging.staging.gravity,
      tolerance: staging.staging.tolerance.distance,
      name: `The mass of ${staging.bodies[body]!.id}`,
      tell: timed.passes.tell,
    });
    if (!curve.success) return curve;
    curves.push(curve.value);
  }
  return { success: true, value: chainCurves(curves) };
}
