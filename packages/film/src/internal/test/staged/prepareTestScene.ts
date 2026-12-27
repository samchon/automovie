import type { IAutoMovieCompilerRequest, IAutoMovieEnvironment,IAutoMovieEnvironmentCollisionWorld, IAutoMovieStagedMotion, IAutoMovieStagingBody, IAutoMovieTolerance } from "@automovie/interface";

import type { IBinding } from "../../binding/IBinding";
import type { IFilmResult } from "../../binding/IFilmResult";
import { frameInputs } from "../../camera/frameInputs";
import { conclude } from "../../diagnostics/conclude";
import type { IStagedScene } from "../../staged/IStagedScene";
import { prepareStagedScene } from "../../staged/prepareStagedScene";
import { prepareStages } from "../../staged/prepareStages";

/**
 * Prepare a compiled motion as the staging of a scene, for a shot whose camera rests.
 *
 * `radius` is what the camera keeps free, metres, also of what stands in the `world`.
 * Absent, nobody asks for a distance.
 */
export function prepareTestScene(motion: IAutoMovieStagedMotion, options: {
  readonly subjects?: readonly unknown[];
  readonly events?: readonly unknown[];
  readonly replaces?: ReadonlyMap<string, IAutoMovieStagingBody.IPlacement>;
  readonly placements?: readonly Pick<IAutoMovieEnvironment.IPlacement, "id" | "path" | "iterations" | "frame">[];
  readonly radius?: number;
  readonly world?: IAutoMovieEnvironmentCollisionWorld;
} = {}): IFilmResult<IStagedScene, IStagedScene | null> {
  const { subjects = [], events = [], replaces = new Map(), placements = [], radius, world = null } = options;
  const tolerance: IAutoMovieTolerance = { distance: 5e-3, angle: 0.1, time: 1e-4 };
  const shot: IBinding["shot"] = {
    id: "shot", subjects, events, focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0 },
    placement: { type: "fixed", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  } as unknown as IBinding["shot"];
  const selection: IBinding.IStaging["selection"] = { target: "staging", id: "yard" };
  const staging: IBinding.IPlayed = { selection, tolerance, replaces, grounds: new Set(),
    asked: { staging: selection }, compiled: { motion, report: { statements: [] } } as unknown as IBinding.IPlayed["compiled"] };
  const request = {} as IAutoMovieCompilerRequest;
  return prepareStagedScene(request, prepareStages(request), { shot, staging },
    frameInputs(shot), placements as readonly IAutoMovieEnvironment.IPlacement[], radius === undefined ? null
      : { radius, world: () => conclude(world, { errors: [], warnings: [] }) });
}
