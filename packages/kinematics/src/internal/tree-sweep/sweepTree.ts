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
let skipScratch: Uint8Array = new Uint8Array(0);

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
  let warnings: StagedFinding[] | null = null;
  if (want.velocities && !(stated.velocity && stated.rates))
    (warnings ??= []).push({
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
  const wantVelocities: boolean = want.velocities === true;
  const wantMass: boolean = want.mass === true;
  const needPoseRates: boolean = wantVelocities || wantMass;
  const pose: IAutoMovieResolvedPose.IBody =
    !needPoseRates || stated.velocity !== null
      ? stated
      : {
          ...stated,
          velocity: stated.velocity ?? {
            linear: { x: 0, y: 0, z: 0 },
            angular: { x: 0, y: 0, z: 0 },
          },
        };
  const weighed: ReturnType<typeof weighLinks> | null = wantMass
    ? known
      ? { masses: known, findings: [] }
      : weighLinks(rig)
    : null;
  if (weighed !== null && weighed.findings.length > 0)
    (warnings ??= []).push(...weighed.findings);

  const linkCount: number = rig.links.length;
  let skip: Uint8Array | null = null;
  if (want.links && !wantMass) {
    if (skipScratch.length < linkCount) skipScratch = new Uint8Array(linkCount);
    skip = skipScratch;
    skip.fill(1, 0, linkCount);
    const wantedLinks: Int32Array = want.links;
    for (let i: number = 0; i < wantedLinks.length; ++i) {
      for (
        let above: number = wantedLinks[i]!;
        above >= 0 && skip[above];
        above = rig.links[above]!.parent
      )
        skip[above] = 0;
    }
    const wantedDerivs: Int32Array | undefined = want.derivatives;
    if (wantedDerivs !== undefined) {
      for (let i: number = 0; i < wantedDerivs.length; ++i) {
        for (
          let above: number = wantedDerivs[i]!;
          above >= 0 && skip[above];
          above = rig.links[above]!.parent
        )
          skip[above] = 0;
      }
    }
    skip[0] = 0;
  }
  const wantDerivs: boolean =
    want.derivatives !== undefined && want.derivatives.length > 0;
  const swept: ISweptLinks = sweepFrames(
    rig,
    pose,
    skip,
    wantVelocities,
    wantDerivs || wantMass,
  );
  const { frames, velocities } = swept;
  if (velocities !== null) {
    if (skip === null) {
      for (let base: number = 3, end: number = 6 * linkCount; base < end; base += 6) {
        velocities[base] = velocities[base]! * DEGREE;
        velocities[base + 1] = velocities[base + 1]! * DEGREE;
        velocities[base + 2] = velocities[base + 2]! * DEGREE;
      }
    } else {
      for (let link: number = 0; link < linkCount; ++link) {
        if (skip[link]) continue;
        const base: number = 6 * link;
        velocities[base + 3] = velocities[base + 3]! * DEGREE;
        velocities[base + 4] = velocities[base + 4]! * DEGREE;
        velocities[base + 5] = velocities[base + 5]! * DEGREE;
      }
    }
  }
  let derivatives: Float64Array[] | null = null;
  if (want.derivatives !== undefined) {
    const dLen: number = want.derivatives.length;
    derivatives = new Array<Float64Array>(dLen);
    for (let i: number = 0; i < dLen; ++i)
      derivatives[i] = writeDerivative(rig, swept, want.derivatives[i]!);
  }
  let massRates: Float64Array | null = null;
  if (weighed !== null && velocities !== null) {
    const { linear, angular } = pose.velocity!;
    massRates = new Float64Array(6 + rig.coordinates.length);
    massRates[0] = linear.x;
    massRates[1] = linear.y;
    massRates[2] = linear.z;
    massRates[3] = angular.x ?? 0;
    massRates[4] = angular.y ?? 0;
    massRates[5] = angular.z ?? 0;
    if (pose.rates) massRates.set(pose.rates, 6);
  }
  const value: AutoMovieKinematicsTreeSweep.ISweep = {
    frames,
    velocities,
    derivatives,
    mass: weighed && sweepMass(
      rig,
      swept,
      AutoMoviePhysicsContentsWeighing.weigh({
        rig, masses: weighed.masses, read: (coordinate) => pose.values[coordinate]!,
      }),
      massRates,
    ),
  };
  return warnings === null
    ? { success: true, value }
    : { success: true, value, warnings };
}
