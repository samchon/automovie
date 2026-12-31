import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { openFit } from "../least-work/openFit";
import type { IMadeMovement } from "./IMadeMovement";
import type { IPasses } from "./IPasses";

/**
 * Tell where the joints and the roots of a movement were written from single seconds and nothing bounds
 * them between.
 *
 * The followers of couplings, the swings at a border and the roots keep what they could not prove with
 * the movement, so a movement that takes them over tells them again.
 */
export function listOpenFits(
  { bodies, staging }: IAutoMovieResolvedStaging,
  { led, swings, carried }: Pick<IMadeMovement, "led" | "swings"> & Partial<Pick<IMadeMovement, "carried">>,
): readonly IPasses.IFinding[] {
  const findings: IPasses.IFinding[] = [];
  const list = (body: number, unproved: IMadeMovement.ILedJoints["unproved"]): void => {
    const { id, rig } = bodies[body]!;
    for (const [coordinate, { start, end }] of unproved ?? []) {
      const { of, axis } = rig.coordinates[coordinate]!;
      findings.push(openFit(
        `${id} ${of}${axis === null ? "" : ` ${axis}`}`,
        coordinateTolerance(rig, coordinate, staging.tolerance),
        start,
        end,
        "AutoMovieKinematicsStepPlaying.play",
      ));
    }
  };
  for (const [body, records] of led ?? [])
    for (const { unproved } of records) list(body, unproved);
  for (const [body, unproved] of swings ?? []) list(body, unproved);
  for (const { section: { body }, root: { open } } of carried?.sections ?? [])
    if (open !== undefined)
      findings.push(openFit(
        `the root of ${bodies[body]!.id}`,
        staging.tolerance.distance,
        open.start,
        open.end,
        "AutoMovieKinematicsStepPlaying.play",
      ));
  return findings;
}
