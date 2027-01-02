import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { linkChain } from "../motion-measuring/linkChain";
import { refuseWay } from "../path-laying/refuseWay";
import { findPieces } from "../pose-joining/findPieces";
import { findPoseHolder } from "../pose-joining/findPoseHolder";
import type { IContactSource } from "./IContactSource";
import type { IPlacedLinks } from "./IPlacedLinks";
import { readContactSide } from "./readContactSide";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";
const WORLD: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Place links of a body at one second by its curves. A body without curves stands where it
 * begins, and so does what its curves say nothing of. Curves that are stated in a frame of no link
 * count in the world, as the solves read them.
 *
 * @param body Number of the body, -1 for the world, whose links all are its frame.
 * @param atStart Use the declared start for this body only, retaining the curves of its holders.
 * @param within Bodies whose place already waits for this one.
 */
export function placeLinks(
  props: IContactSource, body: number, links: readonly number[], second: number, within: readonly number[] = [],
  atStart: boolean = false,
): IAutoMovieStagingResult<IPlacedLinks> {
  if (body === -1)
    return { success: true, value: { values: new Float64Array(0), links: links.map(() => WORLD) } };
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
  // A holder may be reached through several chains. Include the ancestry
  // because a different chain can make a delayed placement cyclic.
  const key = atStart ? undefined : props.placements &&
    `${body}/${Object.is(second, -0) ? "-0" : second}/${links.join()}/${within.join()}`;
  const known = key === undefined ? undefined : props.placements!.get(key);
  if (known) return { success: true, value: known };
  const lookup = atStart ? undefined : props.lookup?.();
  const entry: IAutoMovieResolvedPieces | null = atStart ? null : lookup
    ? lookup.at(body, second, "right")
    : findPieces(pieces, body, second, "right");
  if (!atStart && !entry && (lookup ? lookup.byBody.has(body) : pieces.some((one) => one.body === body)))
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: second,
      expected: `A movement of ${id} at ${second} s`,
      reason: `The curves of ${id} do not cover ${second} s, at which a contact reads it.`,
      fix: "Hand on its curves for the whole contact.",
    }, ["bodies", body]);

  const read = (curve: IAutoMovieStagedCurve): Float64Array => {
    const out: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      "right",
      out,
    );
    return out;
  };
  let values: Float64Array | undefined = start?.values;
  if (entry) {
    values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    for (const link of new Set(links.flatMap((one) => linkChain(rig, one)))) {
      const { first, count } = rig.links[link]!;
      for (let index: number = first; index < first + count; ++index) {
        const curve: IAutoMovieStagedCurve | null = entry.coordinates[index]!;
        values[index] = curve ? read(curve)[0]! : entry.still[index]!;
      }
    }
  }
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
    const under = readContactSide(
      props,
      start.in,
      schedule.seconds[from]!,
      placeLinks,
      [...within, body],
    );
    if (!under.success) return under;
    root =
      AutoMovieGeometryRigidTransform.prepareCompose(under.value)(start.place);
  }
  if (entry && (entry.place || entry.attitude)) {
    const holder = findPoseHolder(staging, body, entry.holder);
    const under = placeLinks(
      props,
      holder?.body ?? -1,
      [holder?.link ?? -1],
      second,
      [...within, body],
    );
    if (!under.success) return under;
    const local: IAutoMovieRigidTransform = root
      ? AutoMovieGeometryRigidTransform.prepareRelative(under.value.links[0]!)(
          root,
        )
      : WORLD;
    const [x, y, z] = entry.place
      ? read(entry.place)
      : [local.position.x, local.position.y, local.position.z];
    const turn = entry.attitude ? read(entry.attitude) : null;
    root = AutoMovieGeometryRigidTransform.prepareCompose(under.value.links[0]!)({
      position: { x: x!, y: y!, z: z! },
      rotation: turn ? AutoMovieGeometryQuaternion.normalize({ x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! }) : local.rotation,
    });
  }
  const placed: IAutoMovieRigidTransform = root!;
  const finish = (result: IPlacedLinks): IAutoMovieStagingResult<IPlacedLinks> => {
    if (key !== undefined) props.placements!.set(key, result);
    return { success: true, value: result };
  };
  if (links.every((link) => link === 0))
    return finish({ values: values!, links: links.map(() => placed) });
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    pose: { body, root: placed, values: values!, velocity: null, rates: null },
    want: { links: Int32Array.from(links) },
  });
  if (!swept.success) return swept;
  const { frames } = swept.value;
  return finish({
    values: values!,
    links: links.map((link) => ({
      position: {
        x: frames[7 * link]!,
        y: frames[7 * link + 1]!,
        z: frames[7 * link + 2]!,
      },
      rotation: {
        x: frames[7 * link + 3]!,
        y: frames[7 * link + 4]!,
        z: frames[7 * link + 5]!,
        w: frames[7 * link + 6]!,
      },
    })),
  });
}
