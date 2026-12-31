import { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IFrameScene } from "./IFrameScene";
import { listLines } from "./listLines";
import { placeLink } from "./placeLink";
import { refuseFrame } from "./refuseFrame";
import { tellRuled } from "./tellRuled";

/**
 * Lay a frame along a line onto the first surface of some bodies that it meets.
 *
 * A body without a place at this moment is passed by, and that is told.
 */
export function placeProjected(
  scene: IFrameScene,
  of: AutoMovieGeometryFrameRuleOperations.IFramePlace,
  bodies: Int32Array,
  along: IAutoMovieVector3,
  velocityOnly: boolean = false,
): IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> {
  const surfaces: AutoMovieGeometryFrameRuleOperations.IFrameSurface[] = [];
  const passed: StagedFinding[] = [];
  for (const body of bodies) {
    const { rig, lines } = scene.bodies[body]!;
    if ((scene.links[body] ?? null) === null) {
      const { errors } = refuseFrame(
        "missing",
        body,
        "A body with a place at this moment",
        `A frame is laid onto ${rig.rig.id}, which has no place at this moment, so its line passes by it.`,
        "Place that body first, or name a body that is present.",
      );
      passed.push(
        ...errors.map((error) => ({ ...error, severity: "warning" as const })),
      );
      continue;
    }
    for (const { link, body: solid, inWorld } of lines?.() ?? listLines(rig))
      surfaces.push({ link: placeLink(scene, body, link, velocityOnly)!, solid, inWorld });
  }
  return addWarnings(
    tellRuled(AutoMovieGeometryFrameRuleOperations.placeProjected(of, surfaces, along, scene.tolerance)),
    [{ warnings: passed }],
  );
}
