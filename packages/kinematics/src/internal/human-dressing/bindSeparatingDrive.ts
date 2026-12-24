import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";
import { bindFastenerDrive } from "./bindFastenerDrive";

/** Prove insertion through the retainer before binding the two slider strokes. */
export function bindSeparatingDrive(
  model: Pick<IDriveModel, "affordances" | "joints" | "solids">,
  row: Reader.IAction,
  props: Separate["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<readonly { articulation: string; input: IDriveInput; pinch: Pinch }[], IAutoMovieCompilerFinding, null> {
  const { pin, pull, side, direction, start, first, transfer, finish } = props;
  const refuse = (field: string, reason: string) => motionFailure(
    "motion.dressing",
    "affordance",
    props.dock,
    "a pin and pull on a common straight guide",
    reason,
    [...path, field],
  );
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const t0 = times.get(start), t1 = times.get(first), t2 = times.get(transfer), t3 = times.get(finish);
  if (t0 !== undefined && t1 !== undefined && t2 !== undefined && t3 !== undefined &&
      t0 < t1 && t1 < t2 && t2 < t3 && t3 <= row.interval.end) {
    // Ordered transfer instants within action interval.
  } else return motionFailure("motion.dressing", "timing", row.action, "two ordered strokes after the approach",
    "The closure has no measured transfer interval.", [...path, "transfer"]);
  if (
    pin.articulation === pull.articulation ||
    pin.pull[0].entity !== pull.pull[0].entity
  )
    return refuse("pin", "The two grips must move independently on the same prop.");
  const find = (id: string) => model.affordances.find((site) => site.id === id);
  const mouth = find(props.mouth), seat = find(props.seat), dock = find(props.dock);
  if (
    mouth?.kind === "circular-aperture" &&
    !mouth.rides &&
    mouth.radius !== undefined &&
    mouth.radius > 0
  ) {
    // Valid stationary circular aperture.
  } else return refuse("mouth", "The entrance must be a stationary circular aperture.");
  if (seat?.kind !== "socket" || seat.rides || dock?.kind !== "socket" || dock.rides !== pull.articulation ||
      V.distance(dock.frame.translation, mouth.frame.translation) > Film.FILM_RIGID)
    return refuse("dock", "The pull must dock at the entrance at zero travel.");
  const normal = Q.rotateVector(mouth.frame.rotation, { x: 0, y: 1, z: 0 });
  const insertion = model.joints.find((joint) => joint.id === pin.articulation);
  const axis = insertion?.axes[0];
  const draw = model.joints.find(
    (joint) => joint.id === pull.articulation,
  )?.axes[0];
  const depth = axis?.range?.[1];
  const alignment = Math.cos(Film.FILM_SITE_ATTITUDE * Q.DEG2RAD);
  for (const socket of [dock, seat])
    if (
      V.dot(Q.rotateVector(socket.frame.rotation, { x: 0, y: 1, z: 0 }), normal) <
      alignment
    )
      return refuse("dock", "The dock and seat must face out of the same guide.");
  if (!insertion || !axis || !draw || !depth || V.dot(axis.direction, normal) > -alignment ||
      V.dot(draw.direction, normal) < alignment ||
      V.distance(V.addScaled(mouth.frame.translation, axis.direction, depth), seat.frame.translation) > Film.FILM_RIGID)
    return refuse("seat", "The pin stop must meet the seat and the pull must depart outwards.");
  // A translating box sweeps the convex hull of its endpoint vertices.
  // The guide cylinder is convex, so testing both sets covers the stroke.
  const parts = new Set([
    ...insertion.parts,
    ...find(pin.articulation)?.parts ?? [],
  ]);
  let leading = Infinity;
  let trailing = -Infinity;
  for (const id of parts) for (const shape of model.solids?.[id] ?? []) {
    if (shape.kind !== "box")
      return refuse("pin", "The pin needs a measured prismatic envelope.");
    const point = Rigid.preparePoint(shape.transform);
    const h = shape.halfExtents;
    for (const x of [-h.x, h.x]) for (const y of [-h.y, h.y]) for (
      const z of
      [-h.z, h.z]
    ) {
      const p = V.subtract(point({ x, y, z }), mouth.frame.translation);
      const q = V.addScaled(p, axis.direction, depth);
      if (
        !(Math.max(V.length(V.cross(p, normal)), V.length(V.cross(q, normal))) <=
        mouth.radius)
      )
        return refuse("mouth", "The moving pin crosses the retainer wall.");
      leading = Math.min(leading, V.dot(p, normal));
      trailing = Math.max(trailing, V.dot(q, normal));
    }
  }
  if (!(Math.abs(leading) <= Film.FILM_RIGID && trailing <= Film.FILM_RIGID))
    return refuse("pin", "The pin must start at the entrance and slide completely inside.");
  const closing = direction === "close";
  const result: { articulation: string; input: IDriveInput; pinch: Pinch }[] = [];
  for (const item of closing ? [pin, pull] : [pull, pin]) {
    const time = result.length ? transfer : first;
    const holdEnd = result.length ? finish : transfer;
    const pinch: Pinch = {
      type: "handFasten",
      props: {
        side: item === pull ? side : side === "left" ? "right" : "left",
        start,
        time,
        holdEnd: "end",
        fastener: { type: "zip", ...item },
        direction,
      },
    };
    // These sliders close at positive travel. The independent pull primitive
    // uses positive travel to open. Bind the drive polarity at the mechanism.
    const bound = bindFastenerDrive(
      model,
      row,
      { ...pinch.props, holdEnd },
      path,
      closing,
    );
    if (!bound.success) return bound;
    result.push({ ...bound.value, pinch });
  }
  return { success: true, value: result };
}
type Pinch = Extract<IHumanAction.Part, { type: "handFasten" }>;

type Separate = Extract<IHumanAction.Part, { type: "handSeparatingZip" }>;
