import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigLoose,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { placeStarts } from "../frame-moving/placeStarts";
import { linkFrame } from "../least-work/linkFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { sweepFrames } from "../tree-sweep/sweepFrames";

/**
 * Read the one cord of a body that hangs between two still holds, or say why the body has none.
 *
 * The rest of such a cord follows from weights alone. Guides, several loose parts, matter that
 * yields or parts and a body that can move are outside of that law.
 *
 * It is as wide as twice its radius. The rig does not state how wide the parts are that lie on it.
 */
export function readHungCord(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly body: number;
}): Pick<AutoMovieKinematicsPathLaying.IDeck, "cord" | "width"> | string {
  const { fixed, start, rig } = props.staging.bodies[props.body]!;
  const loose: readonly IAutoMovieRigLoose[] = rig.rig.loose!;
  const cord: IAutoMovieRigLoose = loose[0]!;
  if (loose.length > 1) return "It has more than one loose part, and they can share the load.";
  if (cord.type !== "cord") return "Its loose part is no cord.";
  if (cord.closed) return "Its cord is a ring.";
  if (cord.guides?.length) return "Its cord runs over guides.";
  if (cord.yields !== undefined || cord.breaks !== undefined || cord.weaker?.length)
    return "Its cord can keep a new shape or part under a load.";
  if (!fixed) return "Its root is not fixed, so its holds can move under the load.";
  if (start?.loose !== undefined) return "An earlier motion left its cord in another state.";
  const pose: IAutoMovieResolvedPose.IBody | undefined = placeStarts(props).value?.bodies
    .find((one) => one.body === props.body);
  if (pose === undefined) return "It has no start from which its holds could be read.";

  const holds: readonly IHold[] = cord.fixed.flatMap(({ link, points, at }) =>
    Array.from(points, (point, index): IHold => ({
      link: rig.links.findIndex(({ id }) => id === link),
      point,
      at: at === undefined ? null : pointAt(at, index),
    })),
  ).sort((a, b) => a.point - b.point);
  if (holds.length !== 2) return `Its cord has ${holds.length} held points and not 2.`;
  const [first, last]: readonly [IHold, IHold] = [holds[0]!, holds[1]!];

  /** Unstretched length from the first hold to each point up to the second one. */
  const ways: number[] = [0];
  const lengths: number[] = [];
  for (let point: number = first.point; point < last.point; ++point) {
    const length: number = AutoMovieGeometryVector3.distance(
      pointAt(cord.rest, point),
      pointAt(cord.rest, point + 1),
    );
    lengths.push(length);
    ways.push(ways.at(-1)! + length);
  }
  // What the bend can change is bounded for a cord that is straight at rest and turns freely in its holds.
  const bend: number = Math.max(cord.bend, cord.flat?.bend ?? 0);
  const direct: number = AutoMovieGeometryVector3.distance(
    pointAt(cord.rest, first.point),
    pointAt(cord.rest, last.point),
  );
  if (bend > 0 && ways.at(-1)! > direct * (1 + ROUNDING))
    return "Its cord resists bending and is not straight without a load.";
  if (bend > 0 && (first.point > 0 || 3 * (last.point + 1) < cord.rest.length))
    return "Its cord resists bending and runs on beyond a hold.";

  const { frames } = sweepFrames(rig, pose, null, false, false);
  let resting: Float64Array | undefined;
  const placeOf = ({ link, point, at }: IHold): IAutoMovieVector3 => {
    const place = AutoMovieGeometryRigidTransform.preparePoint(linkFrame(frames, link));
    if (at !== null) return place(at);
    resting ??= rest();
    const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(linkFrame(resting, link));
    return place(local(pointAt(cord.rest, point)));
  };
  return {
    cord: {
      from: placeOf(first),
      to: placeOf(last),
      lengths,
      density: cord.density,
      stretch: cord.stretch,
      bend,
      gravity: props.staging.staging.gravity,
      // What hangs on a hold or beyond it does not load the span.
      loads: (cord.carries ?? []).flatMap(({ mass, points }): readonly AutoMoviePhysicsCordMechanics.ISpanLoad[] =>
        mass === undefined ? [] : points
          .filter(({ index }) => index > first.point && index < last.point)
          .map(({ index, weight }) => ({ mass: mass * weight, at: ways[index - first.point]!, speed: 0 })),
      ),
    },
    width: 2 * cord.radius,
  };

  /** The links in the frame of the root while every coordinate is at rest. */
  function rest(): Float64Array {
    return sweepFrames(
      rig,
      {
        body: props.body,
        root: AutoMovieGeometryRigReadingOperations.IDENTITY,
        values: Float64Array.from(rig.coordinates, (one) => one.rest),
        velocity: null,
        rates: null,
      },
      null,
      false,
      false,
    ).frames;
  }
}

/** A point of the cord that a link holds. */
interface IHold {
  /** Number of the link. */
  readonly link: number;

  /** Number of the point. */
  readonly point: number;

  /** Its place in the link, or `null` where the rest shape states it. */
  readonly at: IAutoMovieVector3 | null;
}

/**
 * Share of its length by which a straight cord can be longer than its ends are apart through the
 * rounding of its points, as `modelCords` takes it.
 */
const ROUNDING: number = 1e-9;

function pointAt(values: Float64Array, point: number): IAutoMovieVector3 {
  return { x: values[3 * point]!, y: values[3 * point + 1]!, z: values[3 * point + 2]! };
}
