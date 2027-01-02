import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { ISweptLinks } from "./ISweptLinks";
import { sweepFrames } from "./sweepFrames";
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
  { rig, pose: stated, want }: AutoMovieKinematicsTreeSweep.IProps,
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
  if (want.mass)
    (warnings ??= []).push({
      ...stagedFinding(PRODUCER, {
        kind: "uncalculated",
        segments: ["bodies", stated.body],
        value: want.mass,
        expected: "Pure kinematic frame, velocity, or derivative sweep",
        reason: "Mass, centre of mass, inertia, and centroidal momentum calculations are excluded from Kinematics.",
        fix: "Request link frames, velocities, or derivatives without mass properties.",
      }),
      severity: "warning",
    });
  const wantVelocities: boolean = want.velocities === true;
  const pose: IAutoMovieResolvedPose.IBody =
    !wantVelocities || stated.velocity !== null
      ? stated
      : {
          ...stated,
          velocity: stated.velocity ?? {
            linear: { x: 0, y: 0, z: 0 },
            angular: { x: 0, y: 0, z: 0 },
          },
        };

  const linkCount: number = rig.links.length;
  let skip: Uint8Array | null = null;
  if (want.links) {
    const wantedLinks: Int32Array = want.links;
    if (linkCount === 1) {
      // The root is always written in full. Keep its visit bit locally
      // while reading both selections in their original order.
      let pending = true;
      for (let selection = 0; selection < 2; ++selection) {
        const requested = selection === 0 ? wantedLinks : want.derivatives;
        if (selection === 1 && requested === undefined) break;
        for (let i = 0; i < requested!.length; ++i) {
          for (
            let above: number = requested![i]!;
            above >= 0 && above === 0 && pending;
            above = rig.links[above]!.parent
          )
            pending = false;
        }
      }
    } else {
      skip = new Uint8Array(linkCount).fill(1);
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
  }
  const wantDerivs: boolean =
    want.derivatives !== undefined && want.derivatives.length > 0;
  const swept: ISweptLinks = sweepFrames(
    rig,
    pose,
    skip,
    wantVelocities,
    wantDerivs,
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
  const value: AutoMovieKinematicsTreeSweep.ISweep = {
    frames,
    velocities,
    derivatives,
    mass: null,
  };
  return warnings === null
    ? { success: true, value }
    : { success: true, value, warnings };
}
