import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";

/** Bind a pinch to a measured slider and check any required aperture passage. */
export function bindFastenerDrive(
  model: Pick<IDriveModel, "affordances" | "joints" | "solids">,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handFasten" }>["props"],
  path: IDriveInput["path"],
  positiveStroke?: boolean,
): IAutoMovieResult<{ articulation: string; input: IDriveInput; opposite?: Frame }, IAutoMovieCompilerFinding, null> {
  const { fastener, time, holdEnd, direction } = props;
  const refuse = (reason: string) => motionFailure(
    "motion.dressing",
    "affordance",
    row.action,
    "opposing contacts on one bounded slider",
    reason,
    [...path, "fastener"],
  );
  if (props.steady)
    return refuse("The closure requires an independent supporting hand.");
  const thumb = fastener.type === "zip" ? fastener.pull[0] : fastener.button;
  const a = model.affordances.find(({ id }) => id === thumb.site);
  const articulation = fastener.type === "zip"
    ? fastener.articulation
    : a?.rides;
  if (
    !a ||
    !articulation ||
    a.rides !== articulation ||
    !thumb.entity ||
    thumb.along
  )
    return refuse("The first contact must ride the slider.");
  const joint = model.joints.find(({ id }) => id === articulation);
  const axis = joint?.axes[0];
  if (joint?.kind === "slider" && joint.axes.length === 1 && axis?.unit === "m" &&
      axis.range && axis.range[0] === 0 && axis.range[1] > 0) {
    // Valid linear slider with zero stop and positive stroke.
  } else return refuse("The pull needs a linear slider with a zero stop and a positive stroke.");
  if (
    fastener.type === "zip" &&
    fastener.travel !== undefined &&
    fastener.travel !== axis.range[1]
  )
    return refuse("A partial stroke requires an explicit terminal slider coordinate.");
  const slider = model.affordances.find(
    ({ id, kind }) => id === articulation && kind === "slider",
  );
  const parts = new Set([...joint.parts, ...slider?.parts ?? []]);
  const forward = positiveStroke ??
    ((direction ===
    "open") ===
    (fastener.type ===
    "zip"));
  const input: IDriveInput = {
    row,
    path,
    minimumJerk: true,
    keys: [
      { time, travel: forward ? "rest" : "forwardStop" },
      { time: holdEnd, travel: forward ? "forwardStop" : "rest" },
    ],
  };
  if (fastener.type === "button") {
    const { opening, opposite, turn } = fastener;
    const hole = model.affordances.find(({ id }) => id === opening.site);
    if (opening.entity === thumb.entity && !opening.along && !opposite && !turn &&
        hole?.kind === "circular-aperture" && !hole.rides && hole.radius !== undefined &&
        hole.radius > 0) {
      // Valid stationary circular opening on carrier.
    } else return refuse("A translating sphere needs a stationary circular opening on its carrier.");
    const normal = Q.rotateVector(hole.frame.rotation, { x: 0, y: 1, z: 0 });
    const face = Q.rotateVector(a.frame.rotation, { x: 0, y: 1, z: 0 });
    for (const part of parts) for (const shape of model.solids?.[part] ?? []) {
      if (shape.kind !== "sphere" || shape.radius <= 0) continue;
      const centre = shape.transform.position;
      if (
        V.distance(V.addScaled(centre, face, shape.radius), a.frame.translation) >
        Tolerance.FILM_RIGID
      )
        continue;
      // A sphere projects to a disk. A straight slider stays inside the
      // aperture cylinder if both endpoint disks fit, by convexity.
      const start = V.subtract(centre, hole.frame.translation);
      const end = V.addScaled(start, axis.direction, axis.range[1]);
      const before = V.dot(start, normal);
      const after = V.dot(end, normal);
      if (before <= -shape.radius && after >= shape.radius &&
          Math.max(V.length(V.cross(start, normal)), V.length(V.cross(end, normal))) + shape.radius <= hole.radius) {
        return {
          success: true,
          value: {
            articulation,
            input,
            opposite: {
              position: { x: 0, y: -2 * shape.radius, z: 0 },
              rotation: { x: 1, y: 0, z: 0, w: 0 },
            },
          },
        };
      }
    }
    return refuse(
      "The measured sphere must pass completely through the opening without touching its rim.",
    );
  }
  const finger = fastener.pull[1];
  if (thumb.entity !== finger.entity || finger.along)
    return refuse("The pinch needs two native sites on the same prop.");
  const b = model.affordances.find(({ id }) => id === finger.site);
  if (!b || b.rides !== articulation || a.id === b.id)
    return refuse("Both pinch sites must ride the slider.");
  // In box coordinates a face has one signed half extent and two
  // bounded transverse coordinates. Opposing normals alone would also
  // accept sites floating beyond the edges or carried on different solids.
  // A supplied rig can have physical shapes without visual parts. Its
  // slider affordance names the solids that travel on the link.
  const supported = [...parts].some((part) => model.solids?.[part]?.some((
    shape,
  ) => {
    if (shape.kind !== "box") return false;
    const local = Rigid.prepareRelative(shape.transform);
    const [first, second] = [a, b].map(({ frame }) => local({
      position: frame.translation, rotation: frame.rotation,
    }));
    const x = first!, y = second!;
    const normal = { x: 0, y: 1, z: 0 };
    const u = Q.rotateVector(x.rotation, normal);
    const v = Q.rotateVector(y.rotation, normal);
    const keys = ["x", "y", "z"] as const;
    return keys.some((key) => {
      const radius = shape.halfExtents[key];
      const sign = Math.sign(u[key]);
      const alignment = Math.cos(Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD);
      if (!sign || Math.abs(u[key]) < alignment || -sign * v[key] < alignment)
        return false;
      return Math.abs(x.position[key] - sign * radius) <= Tolerance.FILM_RIGID &&
        Math.abs(y.position[key] + sign * radius) <= Tolerance.FILM_RIGID &&
        V.dot(V.subtract(x.position, y.position), u) > 0 &&
        keys.every((other) => other === key ||
          Math.max(Math.abs(x.position[other]), Math.abs(y.position[other])) <= shape.halfExtents[other]);
    });
  }));
  if (!supported)
    return refuse("The slider has no solid supporting the two opposed faces.");
  return { success: true, value: { articulation, input } };
}
