import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
  AutoMovieGeometryFrameRuleOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IFrameScene } from "./IFrameScene";
import { moveFrame } from "./moveFrame";
import { placeLink } from "./placeLink";
import { placeMass } from "./placeMass";
import { placeProjected } from "./placeProjected";
import { refuseFrame } from "./refuseFrame";
import { sameContent } from "./sameContent";
import { tellRuled } from "./tellRuled";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place one frame and tell what moves it. Frames that it names are placed first,
 * and what was assumed for them is told with it.
 *
 * @param velocityOnly Carry one twist from each leaf when no caller needs the
 *   individual columns. The same frame rules then act on six values per input.
 */
export function placeFrame(
  scene: IFrameScene,
  frame: IAutoMovieResolvedFrame,
  velocityOnly: boolean = false,
): IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> {
  const give = (
    velocity: Required<IAutoMovieStagingVelocity> | null,
  ): Float64Array | null => velocity && Float64Array.of(
    velocity.linear.x, velocity.linear.y, velocity.linear.z,
    ...[velocity.angular.x, velocity.angular.y, velocity.angular.z].map((
      turn: number,
    ): number => turn * AutoMovieGeometryQuaternion.DEG2RAD),
  );
  const recall = (
    reason: string,
  ): IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> => {
    const kept: AutoMovieKinematicsFrameReading.IKept | undefined = scene.kept.find(
      (one) => sameContent(one.frame, frame),
    );
    return kept
      ? {
          success: true,
          value: {
            at: kept.at,
            sources: [],
            given: give(kept.velocity ?? { linear: NONE, angular: NONE }),
          },
        }
      : refuseFrame(
          "missing",
          null,
          "The place that the frame has there",
          reason,
          "Read that moment first, and hand its place on.",
        );
  };

  if (frame.type === "loose") {
    const site: AutoMovieKinematicsFrameReading.ILoose | undefined = scene.loose.find(
      (one) => sameContent(one.frame, frame),
    );
    if (site)
      return { success: true, value: { at: site.at, sources: [], given: give(site.velocity) } };
    const track: AutoMovieKinematicsFrameReading.IKept | undefined = scene.kept.find(
      (one) => sameContent(one.frame, frame),
    );
    return track
      ? {
          success: true,
          value: {
            at: track.at,
            sources: [],
            given: give(track.velocity ?? null),
          },
        }
      : refuseFrame(
          "missing",
          frame.site,
          `The place of site ${frame.site} on a loose part`,
          "A frame follows the points of a loose part, and they are not known at this moment.",
          "Compute the loose part first, or name a site on a link.",
        );
  }
  if (frame.type === "fixed") {
    if (frame.body < 0)
      return { success: true, value: { at: frame.transform, sources: [], given: new Float64Array(6) } };
    const link: AutoMovieGeometryFrameRuleOperations.IFramePlace | null = placeLink(
      scene,
      frame.body,
      frame.link,
      velocityOnly,
    );
    // With neither velocity nor derivative columns there is no twist to relay.
    if (velocityOnly && link?.given === null) {
      const { position, rotation } = frame.transform;
      return {
        success: true,
        value: {
          at: AutoMovieGeometryRigidTransform.prepareCompose(link.at)({ position, rotation }),
          sources: link.sources,
          given: null,
        },
      };
    }
    return link !== null
      ? { success: true, value: AutoMovieGeometryFrameRuleOperations.fixFrame(link, frame.transform) }
      : refuseFrame(
          "missing",
          frame.body,
          `The links of ${scene.bodies[frame.body]!.rig.rig.id}`,
          `A frame is fixed to ${scene.bodies[frame.body]!.rig.rig.id}, which has no place at this moment.`,
          "Place that body first, or name a frame of a body that is present.",
        );
  }

  const { rule } = frame;
  if (rule.type === "held")
    return recall(`A frame stays where it was at moment ${frame.moment}, and that place is not given.`);
  if (rule.type === "delayed")
    return recall(`A frame is where it was ${rule.seconds} s ago, and that place is not given.`);
  if (rule.type === "base") {
    if (rule.without)
      return recall(`A frame is read from the movement without ${rule.without.join(", ")}, and that place is not given.`);
    if (
      scene.bases === null ||
      scene.kept.some((one) => sameContent(one.frame, frame))
    )
      return recall("A frame asks where its body would be without any correction, and that place is not given.");
    const based: IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> = placeFrame(
      { ...scene, links: scene.bases },
      frame.of[0]!,
      velocityOnly,
    );
    if (!based.success) return based;
    return {
      ...based,
      value: {
        at: based.value.at,
        sources: [],
        given: give(moveFrame(scene.bases, based.value)),
      },
    };
  }
  if (rule.type === "mass") return placeMass(scene, frame.bodies, velocityOnly);

  const of: AutoMovieGeometryFrameRuleOperations.IFramePlace[] = [];
  const named: IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace>[] = [];
  for (const inner of frame.of) {
    const placed: IAutoMovieStagingResult<AutoMovieGeometryFrameRuleOperations.IFramePlace> = placeFrame(
      scene,
      inner,
      velocityOnly,
    );
    if (!placed.success) return placed;
    of.push(placed.value);
    named.push(placed);
  }
  if (rule.type === "carried")
    return addWarnings(
      { success: true, value: AutoMovieGeometryFrameRuleOperations.placeCarried(of[0]!, of[1]!, of[2]!).value },
      named,
    );
  if (rule.type === "aligned")
    return addWarnings(
      { success: true, value: AutoMovieGeometryFrameRuleOperations.placeAligned(of[0]!, of[1]!).value },
      named,
    );
  if (rule.type === "between")
    return addWarnings(
      tellRuled(
        AutoMovieGeometryFrameRuleOperations.placeBetween(
          of,
          rule.members.map(({ weight }) => weight),
        ),
      ),
      named,
    );
  if (rule.type === "aimed")
    return addWarnings(
      tellRuled(
        AutoMovieGeometryFrameRuleOperations.placeAimed(of[0]!, of[1]!, rule.axis, rule.upright ?? null),
      ),
      named,
    );
  if (rule.type === "projected")
    return addWarnings(placeProjected(scene, of[0]!, frame.bodies, rule.direction ?? { x: 0, y: -1, z: 0 }, velocityOnly), named);
  const shift: IAutoMovieVector3 = {
    x: rule.shift?.x ?? 0,
    y: rule.shift?.y ?? 0,
    z: rule.shift?.z ?? 0,
  };
  const rotation: IAutoMovieQuaternion = rule.by.rotation;
  return addWarnings(
    {
      success: true,
      value: AutoMovieGeometryFrameRuleOperations.fixFrame(of[0]!, {
        position: AutoMovieGeometryVector3.add(rule.by.position, shift),
        rotation,
      }),
    },
    named,
  );
}
