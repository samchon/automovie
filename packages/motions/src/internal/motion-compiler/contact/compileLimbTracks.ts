import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import { prepareProjectHumanLimb } from "../../arm-pose-planning/prepareProjectHumanLimb";
import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import type { HumanLimbFitPolicy } from "../../limb-chain-placement/HumanLimbFitPolicy";
import type { IHumanLimbTrials } from "../../limb-chain-placement/IHumanLimbTrials";
import type { IHumanLimbTrackKeys } from "../../prepared-tracks/IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import type { ICompiledLimbTracks } from "./ICompiledLimbTracks";
import { bindLimbOpening } from "./bindLimbOpening";
import { guardLimbData } from "./guardLimbData";

/**
 * Compile one sequence of limb fits on a prepared rig.
 *
 * Separate dependencies as in Drake a09e1934, DifferentialInverseKinematicsSystem
 * (plant_context_cache and cartesian_desires_cache). Each limb binds one solver.
 * A pose assembled here can supply geometry across targets. An attachment,
 * another limb or a caller's own continuation workspace keeps its own demand.
 * Each fit still admits its goal and checks its own clearance and contacts.
 *
 * The preparation owns the readers and the poses it issued, and no reader is
 * published in the resulting curves.
 */
export function compileLimbTracks(
  body: IAutoMovieMotionHumanBody,
): ICompiledLimbTracks {
  type Project = ReturnType<typeof prepareProjectHumanLimb>;
  type Source = NonNullable<IHumanLimbTrials["source"]>;
  interface IGeometry {
    unchanged: () => boolean;
    data: Pick<Source, "view" | "image" | "others" | "authored" | "trunk">;
  }
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> = prepareAssembleSelectedHumanPosture(
    body,
    body.skeleton.bones,
  );
  const issued: Set<IAutoMoviePose> = new Set();
  const readers: Partial<Record<AutoMovieHumanLimb, Project>> = {};
  const opening: ReturnType<typeof bindLimbOpening> = bindLimbOpening(body);

  function pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    const placed: IAutoMoviePose = assemble(posture).pose;
    issued.add(placed);
    return placed;
  }

  function fit(
    track: IHumanLimbTrackKeys,
  ): ReturnType<typeof prepareHumanLimbTrackResult> {
    return prepareHumanLimbTrackResult(track, opening, projector);
  }

  function projector(
    owner: IAutoMovieMotionHumanBody,
    limb: AutoMovieHumanLimb,
    policy: HumanLimbFitPolicy = "ordinary",
  ): Project {
    if (owner !== body || policy !== "key")
      return prepareProjectHumanLimb(owner, limb, policy);
    readers[limb] ??= bind(limb, prepareProjectHumanLimb(body, limb, policy));
    return readers[limb];
  }

  function bind(limb: AutoMovieHumanLimb, project: Project): Project {
    // A Drake system declares one cache entry per value, and each context
    // holds that entry's value, recomputed once a prerequisite's ticket
    // changes (drake a09e1934, BSD-3-Clause,
    // `multibody/inverse_kinematics/differential_inverse_kinematics_system.cc`,
    // `plant_context_cache`). Here a pose this preparation issued is the
    // context: the limb's reader holds the geometry fitted on each, with the
    // check that its data still hold, for as long as the preparation lives.
    const geometry: Map<IAutoMoviePose, IGeometry> = new Map();
    return (...args: Parameters<Project>): IAutoMovieSeededChainFit => {
      const [base, goal, placed, rival, near, supplied]: Parameters<Project> = args;
      if (supplied !== undefined || near !== undefined || rival !== undefined ||
          !issued.has(base) || placed.length !== 0 || "on" in goal ||
          "clear" in goal || "clearExternal" in goal || "clearance" in goal ||
          "clearanceOn" in goal || "rests" in goal || "family" in goal)
        return project(...args);

      // Never carry over a prior goal or its bend-dependent distance reader.
      const previous: IGeometry | undefined = geometry.get(base);
      if (previous !== undefined && !previous.unchanged()) {
        issued.delete(base);
        geometry.delete(base);
        return project(...args);
      }
      const trials: IHumanLimbTrials = {};
      if (previous !== undefined)
        trials.source =
          { ...previous.data, body, limb, pose: base, goal, placed, rival };
      const unchanged: (() => boolean) | undefined =
        previous === undefined ? guardLimbData(base) : undefined;
      const result: IAutoMovieSeededChainFit =
        project(base, goal, placed, rival, near, trials);
      if (unchanged !== undefined && trials.source !== undefined && unchanged()) {
        const { view, image, others, authored, trunk }: Source = trials.source;
        geometry.set(base, {
          unchanged,
          data: {
            view,
            image,
            others,
            ...(authored && { authored }),
            ...(trunk && { trunk }),
          },
        });
      }
      return result;
    };
  }

  return { pose, fit };
}
