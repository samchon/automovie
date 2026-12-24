import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieRigidTransform, IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import { findPoseHolder } from "../pose-joining/findPoseHolder";
import type { IPlacedLinks } from "./IPlacedLinks";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";
const WORLD: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/**
 * Place links of a body at one second by its curves. A body without curves stands where it
 * begins, and so does what its curves say nothing of.
 *
 * @param body Number of the body, -1 for the world, whose links all are its frame.
 * @param within Bodies whose place already waits for this one.
 */
export function placeLinks(
  props: AutoMovieKinematicsContactPlacing.IProps, body: number, links: readonly number[], second: number, within: readonly number[] = [],
): IAutoMovieStagingResult<IPlacedLinks> {
  if (body === -1) return { success: true, value: { values: new Float64Array(0), links: links.map(() => WORLD) } };
  const { staging, schedule, pieces } = props;
  const { id, rig, start, from } = staging.bodies[body]!;
  if (within.includes(body))
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: id,
      expected: "A body whose place does not wait for itself",
      reason: `${[...within, body].map((one) => staging.bodies[one]!.id).join(" stands in ")}, so none of them has a place.`,
      fix: "State the root of one of them in the world.",
    }, ["bodies", body]);
  const entry: IAutoMovieResolvedPieces | null = findPieces(pieces, body, second, "right");
  if (!entry && pieces.some((one) => one.body === body))
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: second,
      expected: `A movement of ${id} at ${second} s`,
      reason: `The curves of ${id} do not cover ${second} s, at which a contact reads it.`,
      fix: "Hand on its curves for the whole contact.",
    }, ["bodies", body]);

  const read = (curve: IAutoMovieStagedCurve): Float64Array => {
    const out: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", out);
    return out;
  };
  const values: Float64Array | undefined = entry
    ? Float64Array.from(entry.coordinates, (curve, index) => (curve ? read(curve)[0]! : entry.still[index]!))
    : start?.values;
  let root: IAutoMovieRigidTransform | null = null;
  if (!entry?.place || !entry.attitude) {
    if (!start)
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: id,
        expected: `A movement of ${id}, or the place at which it begins`,
        reason: `Neither a curve nor a start tells where ${id} is at ${second} s.`,
        fix: "State its start, or a path of its root.",
      }, ["bodies", body]);
    if (start.in.type !== "fixed")
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: start.in.type,
        expected: "A start in a frame that is rigid in a link or in the world",
        reason: `${id} begins in a frame that a rule makes from others, and a contact does not read those yet.`,
        fix: "State the start in the frame of a link or a site.",
      }, ["bodies", body]);
    const under = placeLinks(props, start.in.body, [start.in.link], schedule.seconds[from]!, [...within, body]);
    if (!under.success) return under;
    root = [start.in.transform, start.place].reduce(
      (parent, local) => AutoMovieGeometryRigidTransform.prepareCompose(parent)(local), under.value.links[0]!,
    );
  }
  if (entry && (entry.place || entry.attitude)) {
    const holder = findPoseHolder(staging, body, entry.holder);
    if (holder === undefined)
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: entry.holder,
        expected: "A root in the world or in a link of another body",
        reason: `The curves of ${id} are stated in the frame of statement ${entry.holder}, which is not rigid in a link of another body.`,
        fix: "State the root in the world.",
      }, ["bodies", body]);
    const under = placeLinks(props, holder?.body ?? -1, [holder?.link ?? -1], second, [...within, body]);
    if (!under.success) return under;
    const local: IAutoMovieRigidTransform = root
      ? AutoMovieGeometryRigidTransform.prepareRelative(under.value.links[0]!)(root)
      : WORLD;
    const [x, y, z] = entry.place ? read(entry.place) : [local.position.x, local.position.y, local.position.z];
    const turn = entry.attitude ? read(entry.attitude) : null;
    root = AutoMovieGeometryRigidTransform.prepareCompose(under.value.links[0]!)({
      position: { x: x!, y: y!, z: z! },
      rotation: turn ? AutoMovieGeometryQuaternion.normalize({ x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! }) : local.rotation,
    });
  }
  const placed: IAutoMovieRigidTransform = root!;
  if (links.every((link) => link === 0)) return { success: true, value: { values: values!, links: links.map(() => placed) } };
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig, pose: { body, root: placed, values: values!, velocity: null, rates: null }, want: { links: Int32Array.from(links) },
  });
  if (!swept.success) return swept;
  const { frames } = swept.value;
  return {
    success: true,
    value: {
      values: values!,
      links: links.map((link) => ({
        position: { x: frames[7 * link]!, y: frames[7 * link + 1]!, z: frames[7 * link + 2]! },
        rotation: { x: frames[7 * link + 3]!, y: frames[7 * link + 4]!, z: frames[7 * link + 5]!, w: frames[7 * link + 6]! },
      })),
    },
  };
}
