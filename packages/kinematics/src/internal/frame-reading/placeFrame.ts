import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameScene } from "./IFrameScene";
import { moveFrame } from "./moveFrame";
import { placeAimed } from "./placeAimed";
import { placeBetween } from "./placeBetween";
import { placeMass } from "./placeMass";
import { refuseFrame } from "./refuseFrame";
import { relayFrames } from "./relayFrames";
import { sameContent } from "./sameContent";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Place one frame and tell what moves it. Frames that it names are placed first, and what was assumed for them is told with it. */
export function placeFrame(scene: IFrameScene, frame: IAutoMovieResolvedFrame): IAutoMovieStagingResult<IFramePlace> {
  const { rotateVector, multiply, normalize } = AutoMovieGeometryQuaternion;
  const { add, cross } = AutoMovieGeometryVector3;
  const give = (velocity: Required<IAutoMovieStagingVelocity> | null): Float64Array | null => velocity && Float64Array.of(
    velocity.linear.x, velocity.linear.y, velocity.linear.z,
    ...[velocity.angular.x, velocity.angular.y, velocity.angular.z].map((turn: number): number => turn * AutoMovieGeometryQuaternion.DEG2RAD),
  );
  const fix = (of: IFramePlace, { position, rotation }: IAutoMovieRigidTransform): IFramePlace => {
    const arm: IAutoMovieVector3 = rotateVector(of.at.rotation, position);
    return relayFrames(
      { position: add(of.at.position, arm), rotation: normalize(multiply(of.at.rotation, rotation)) },
      [{ of, rule: ({ linear, angular }) => ({ linear: add(linear, cross(angular, arm)), angular }) }],
    );
  };
  const recall = (reason: string): IAutoMovieStagingResult<IFramePlace> => {
    const kept: AutoMovieKinematicsFrameReading.IKept | undefined = scene.kept.find((one) => sameContent(one.frame, frame));
    return kept
      ? { success: true, value: { at: kept.at, sources: [], given: give(kept.velocity ?? { linear: NONE, angular: NONE }) } }
      : refuseFrame("missing", null, "The place that the frame has there", reason, "Read that moment first, and hand its place on.");
  };

  if (frame.type === "loose") {
    const site: AutoMovieKinematicsFrameReading.ILoose | undefined = scene.loose.find((one) => sameContent(one.frame, frame));
    return site
      ? { success: true, value: { at: site.at, sources: [], given: give(site.velocity) } }
      : refuseFrame("missing", frame.site, `The place of site ${frame.site} on a loose part`, "A frame follows the points of a loose part, and they are not known at this moment.", "Compute the loose part first, or name a site on a link.");
  }
  if (frame.type === "fixed") {
    if (frame.body < 0) return { success: true, value: { at: frame.transform, sources: [], given: new Float64Array(6) } };
    const swept = scene.links[frame.body] ?? null;
    if (swept === null)
      return refuseFrame("missing", frame.body, `The links of ${scene.bodies[frame.body]!.rig.rig.id}`, `A frame is fixed to ${scene.bodies[frame.body]!.rig.rig.id}, which has no place at this moment.`, "Place that body first, or name a frame of a body that is present.");
    const [x, y, z, a, b, c, d] = swept.frames.subarray(7 * frame.link, 7 * frame.link + 7);
    const still: Float64Array = new Float64Array(36);
    for (let axis: number = 0; axis < 6; ++axis) still[7 * axis] = 1;
    return {
      success: true,
      value: fix({
        at: { position: { x: x!, y: y!, z: z! }, rotation: { x: a!, y: b!, z: c!, w: d! } },
        sources: [{ body: frame.body, link: frame.link, matrix: still }], given: new Float64Array(6),
      }, frame.transform),
    };
  }

  const { rule } = frame;
  if (rule.type === "held") return recall(`A frame stays where it was at moment ${frame.moment}, and that place is not given.`);
  if (rule.type === "base") {
    if (rule.without) return recall(`A frame is read from the movement without ${rule.without.join(", ")}, and that place is not given.`);
    if (scene.bases === null)
      return refuseFrame("missing", null, "The bodies where only their bases place them", "A frame asks where its body would be without any correction, and that movement is not given.", "Lay the bases first.");
    const based: IAutoMovieStagingResult<IFramePlace> = placeFrame({ ...scene, links: scene.bases }, frame.of[0]!);
    if (!based.success) return based;
    return { ...based, value: { at: based.value.at, sources: [], given: give(moveFrame(scene.bodies, scene.bases, based.value)) } };
  }
  if (rule.type === "mass") return placeMass(scene, frame.bodies);
  if (rule.type === "projected")
    return refuseFrame("unsupported", null, "A frame that is fixed, beside, between, aimed or on a mass", "A frame is laid onto a surface along a line, and the search for that surface is not implemented yet.", "Name a site or a place in the world on that surface.");

  const of: IFramePlace[] = [];
  const named: IAutoMovieStagingResult<IFramePlace>[] = [];
  for (const inner of frame.of) {
    const placed: IAutoMovieStagingResult<IFramePlace> = placeFrame(scene, inner);
    if (!placed.success) return placed;
    of.push(placed.value);
    named.push(placed);
  }
  if (rule.type === "between") return addWarnings(placeBetween(of, rule.members.map(({ weight }) => weight)), named);
  if (rule.type === "aimed") return addWarnings(placeAimed(of[0]!, of[1]!, rule.axis, rule.upright ?? null), named);
  const shift: IAutoMovieVector3 = { x: rule.shift?.x ?? 0, y: rule.shift?.y ?? 0, z: rule.shift?.z ?? 0 };
  const rotation: IAutoMovieQuaternion = rule.by.rotation;
  return addWarnings({ success: true, value: fix(of[0]!, { position: add(rule.by.position, shift), rotation }) }, named);
}
