import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { AskedDirection } from "../statement-measuring/AskedDirection";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Keep links of bodies with unknowns where they are before the solve, with the velocity that
 * they have there.
 *
 * Each is one more pair of frames that hold together, like the ends of a closed loop: its place
 * in the world and the link itself. So it needs no statement and counts before every wish.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function keepLinks(
  { staging, near, stays = [] }: Pick<AutoMovieKinematicsPoseSolve.IProps, "staging" | "near" | "stays">,
  bodies: readonly IPoseProblem.IBody[],
  begin: number,
  findings: StagedFinding[],
): readonly IPoseProblem.IKeptFrames[] {
  const found: IPoseProblem.IKeptFrames[] = [];
  for (const { body, link } of stays) {
    const place: number = bodies.findIndex((one) => one.body === body);
    // A body without unknowns does not move anyway.
    if (place < 0) continue;
    const { rig } = staging.bodies[body]!;
    const swept: AutoMovieKinematicsTreeSweep.ISweep | null = takeStaged(
      AutoMovieKinematicsTreeSweep.sweep({
        rig,
        pose: near.bodies.find((one) => one.body === body)!,
        want: { links: Int32Array.of(link), velocities: true },
      }),
      findings,
    );
    if (swept === null) continue;
    const at: Float64Array = swept.frames.subarray(7 * link, 7 * link + 7);
    const moves: Float64Array = swept.velocities!.subarray(
      6 * link,
      6 * link + 6,
    );
    const back: Float64Array = Float64Array.of(
      -at[3]!,
      -at[4]!,
      -at[5]!,
      at[6]!,
    );
    const rates: Float64Array = new Float64Array(6);
    for (const first of [0, 3])
      AutoMovieGeometryRotationVectorOperations.turnVector(
        back,
        0,
        moves[first]!,
        moves[first + 1]!,
        moves[first + 2]!,
        rates,
        first,
      );
    found.push({
      number: begin - found.length,
      body: place,
      part: rig.links[link]!.id,
      outline: null,
      ask: {
        type: "hold",
        a: {
          ...WORLD_FRAME,
          transform: {
            position: { x: at[0]!, y: at[1]!, z: at[2]! },
            rotation: { x: at[3]!, y: at[4]!, z: at[5]!, w: at[6]! },
          },
        },
        b: { ...WORLD_FRAME, body, link },
        surfaces: null,
        directions: Array.from(
          rates,
          (rate): AskedDirection => ({
            type: "range",
            least: 0,
            most: 0,
            leastRate: rate,
            mostRate: rate,
          }),
        ),
        tolerance: staging.staging.tolerance,
      },
    });
  }
  return found;
}
