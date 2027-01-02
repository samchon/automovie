import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IGltfNode } from "../gltf/IGltfNode";
import type { IDelayedClock } from "./IDelayedClock";
import { measureNodeReach } from "./measureNodeReach";
import { measureTrack } from "./measureTrack";
import { trackProblem } from "./trackProblem";

/**
 * Measure every written channel of a capture against its source. The film compiler
 * judges the outcomes by the budgets and grants of the request. The findings tell what
 * the source contradicts and what has no number to state.
 *
 * @param nodes Finds the nodes of the file that a take moves, at rest.
 */
export function measureTracks(
  takes: readonly IAutoMovieFilmDeliveryCapture.ITake[],
  nodes: (take: IAutoMovieFilmDeliveryCapture.ITake) => readonly IGltfNode[],
  clock?: (take: IAutoMovieFilmDeliveryCapture.ITake, times: readonly number[]) => IDelayedClock,
): {
  readonly outcomes: readonly IAutoMovieExportOutcome[];
  readonly findings: readonly IAutoMovieExportError[];
} {
  const outcomes: IAutoMovieExportOutcome[] = [];
  const findings: IAutoMovieExportError[] = [];
  for (const take of takes) {
    let reach: Float64Array | undefined;
    for (const [slot, { measure, channels }] of take.tracks.entries()) {
      const measured: ReturnType<typeof measureTrack> = measureTrack(
        take,
        slot,
        take.snapshot ? undefined : clock?.(take, channels[0]!.times),
      );
      if (measured.finding) findings.push(measured.finding);
      for (const outcome of measured.outcomes) {
        const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
        const channel: IAutoMovieFilmDeliveryPlan.IChannel = channels[0]!;
        // A curve that passes zero or leaves the range of numbers.
        if (evidence.type !== "measured" || evidence.maximum === Infinity) {
          findings.push(trackProblem("The decoded sample is not finite.", outcome.source));
          outcomes.push(outcome);
          continue;
        }
        if (
          take.snapshot || outcome.feature !== "animation" || measure !== "turn" || channel.type !== "node"
        ) {
          outcomes.push(outcome);
          continue;
        }
        reach ??= measureNodeReach(nodes(take), take);
        const radius: number = reach[channel.node]!;
        const displacement: number =
          radius * (2 * AutoMovieGeometryMath.sin(evidence.maximum / 2));
        // The lengths of a chain can overflow together.
        if (displacement < Infinity)
          outcomes.push({
            ...outcome,
            evidence: [{
              ...evidence,
              witness: [
                ...evidence.witness,
                "sampled-node-origin-reach-m",
                String(radius),
                "sampled-node-origin-rotation-displacement-limit-m",
                String(displacement),
              ],
            }],
          });
        else {
          findings.push(trackProblem("A rotation cannot be scoped to a finite descendant reach.", outcome.source));
          outcomes.push(outcome);
        }
      }
    }
  }
  return { outcomes, findings };
}
