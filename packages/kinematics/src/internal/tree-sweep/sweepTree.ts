import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { ISweptLinks } from "./ISweptLinks";
import { sweepFrames } from "./sweepFrames";
import { sweepMass } from "./sweepMass";
import { weighLinks } from "./weighLinks";
import { writeDerivative } from "./writeDerivative";

const PRODUCER: string = "AutoMovieKinematicsTreeSweep.sweep";
const DEGREE: number = 180 / Math.PI;

/**
 * Answer one request of the sweep: the frames and what was wanted beside them.
 *
 * What the pose or the rig does not state is assumed with a warning, so every body has an
 * answer: a speed that is missing is 0, and a mass is that of `weighLinks`. The rooms of the
 * links are as full as the channels of the pose say.
 */
export function sweepTree(
  { rig, pose: stated, want, masses: known }: AutoMovieKinematicsTreeSweep.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> {
  const warnings: StagedFinding[] = [];
  if (want.velocities && !(stated.velocity && stated.rates))
    warnings.push({
      ...stagedFinding(PRODUCER, {
        kind: "missing",
        segments: ["bodies", stated.body],
        value: null,
        expected: `The velocity of the root and the rate of each coordinate of ${rig.rig.id}`,
        reason: `The pose of ${rig.rig.id} states where it is and not all of how it moves. What it does not state counts as resting.`,
        fix: "Ask with the rates of the pose, or without velocities.",
      }),
      severity: "warning",
    });
  const pose: IAutoMovieResolvedPose.IBody = {
    ...stated,
    velocity: stated.velocity ?? { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
    rates: stated.rates ?? new Float64Array(rig.coordinates.length),
  };
  const weighed: ReturnType<typeof weighLinks> | null = want.mass
    ? known
      ? { masses: known, findings: [] }
      : weighLinks(rig)
    : null;
  if (weighed) warnings.push(...weighed.findings);

  let skip: Uint8Array | null = null;
  if (want.links && !want.mass) {
    skip = new Uint8Array(rig.links.length).fill(1);
    for (const asked of [want.links, want.derivatives ?? new Int32Array()])
      for (const link of asked)
        for (
          let above: number = link;
          above >= 0 && skip[above];
          above = rig.links[above]!.parent
        )
          skip[above] = 0;
    skip[0] = 0;
  }
  const swept: ISweptLinks = sweepFrames(
    rig,
    pose,
    skip,
    want.velocities === true,
  );
  const { frames, velocities } = swept;
  const { linear, angular } = pose.velocity!;
  if (velocities)
    for (let link: number = 0; link < rig.links.length; ++link)
      for (let axis: number = 3; axis < 6; ++axis)
        velocities[6 * link + axis] = velocities[6 * link + axis]! * DEGREE;
  return {
    success: true,
    value: {
      frames,
      velocities,
      derivatives: want.derivatives
        ? Array.from(want.derivatives, (link: number): Float64Array =>
            writeDerivative(rig, swept, link),
          )
        : null,
      mass: weighed && sweepMass(
        rig,
        swept,
        AutoMoviePhysicsContentsWeighing.weigh({
          rig, masses: weighed.masses, read: (coordinate) => pose.values[coordinate]!,
        }),
        velocities && Float64Array.of(
          linear.x, linear.y, linear.z,
          angular.x ?? 0, angular.y ?? 0, angular.z ?? 0,
          ...pose.rates!,
        ),
      ),
    },
    ...(warnings.length > 0 && { warnings }),
  };
}
