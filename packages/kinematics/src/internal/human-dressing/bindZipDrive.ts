import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";

/** A prismatic pull travels from its closed zero stop to its open upper stop. */
export function bindZipDrive(
  model: Pick<IDriveModel, "affordances" | "joints" | "solids">,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handFasten" }>["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<{ articulation: string; input: IDriveInput }, IAutoMovieCompilerFinding, null> {
  const { fastener, time, holdEnd, direction } = props;
  const refuse = (reason: string) => motionFailure("motion.dressing", "affordance", row.action,
    "opposite material faces on one bounded zipper slider", reason, [...path, "fastener"]);
  if (fastener.type !== "zip" || props.steady)
    return refuse("The closure requires an independent supporting hand or button passage.");
  const { pull, articulation, travel } = fastener;
  const joint = model.joints.find(({ id }) => id === articulation);
  const axis = joint?.axes[0];
  if (joint?.kind !== "slider" || joint.axes.length !== 1 || axis?.unit !== "m" ||
      !axis.range || axis.range[0] !== 0 || !(axis.range[1] > 0 && Number.isFinite(axis.range[1])))
    return refuse("The pull needs a linear slider with a zero stop and a positive stroke.");
  if (travel !== undefined && travel !== axis.range[1])
    return refuse("A partial stroke requires an explicit terminal slider coordinate.");
  const [thumb, finger] = pull;
  if (!thumb.entity || thumb.entity !== finger.entity || thumb.along || finger.along)
    return refuse("The pinch needs two native sites on the same prop.");
  const a = model.affordances.find(({ id }) => id === thumb.site);
  const b = model.affordances.find(({ id }) => id === finger.site);
  if (!a || !b || a.rides !== articulation || b.rides !== articulation || a.id === b.id)
    return refuse("Both pinch sites must ride the slider.");
  // In box coordinates a face has one signed half extent and two
  // bounded transverse coordinates. Opposing normals alone would also
  // accept sites floating beyond the edges or carried on different solids.
  // A supplied rig can have physical shapes without visual parts. Its
  // slider affordance names the solids that travel on the link.
  const slider = model.affordances.find(({ id, kind }) => id === articulation && kind === "slider");
  const parts = new Set([...joint.parts, ...slider?.parts ?? []]);
  const supported = [...parts].some((part) => model.solids?.[part]?.some((shape) => {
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
      if (!sign || Math.abs(u[key]) < alignment || -sign * v[key] < alignment) return false;
      return Math.abs(x.position[key] - sign * radius) <= Tolerance.FILM_RIGID &&
        Math.abs(y.position[key] + sign * radius) <= Tolerance.FILM_RIGID &&
        V.dot(V.subtract(x.position, y.position), u) > 0 &&
        keys.every((other) => other === key ||
          Math.max(Math.abs(x.position[other]), Math.abs(y.position[other])) <= shape.halfExtents[other]);
    });
  }));
  if (!supported) return refuse("The slider has no solid supporting the two opposed faces.");
  const opening = direction === "open";
  return { success: true, value: { articulation, input: {
    row, path, minimumJerk: true, keys: [
      { time, travel: opening ? "rest" : "forwardStop" },
      { time: holdEnd, travel: opening ? "forwardStop" : "rest" },
    ],
  } } };
}
