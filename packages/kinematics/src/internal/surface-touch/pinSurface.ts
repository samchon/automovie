import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { linkFrame } from "../least-work/linkFrame";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { composePlaces } from "../motion-measuring/composePlaces";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import type { PinnedFrame } from "./PinnedFrame";

/** A loose surface moves rigidly if every point used for both position and attitude stays on one link. */
export function pinSurface(
  staging: {
    readonly bodies: readonly Pick<IAutoMovieResolvedStaging["bodies"][number], "rig">[];
    readonly statements?: IAutoMovieResolvedStaging["statements"];
  },
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrame {
  if (frame.type === "fixed") return frame;
  if (frame.type === "derived") {
    if (frame.rule.type !== "offset" || frame.rule.scatter) return frame;
    const base = pinSurface(staging, frame.of[0]!);
    if (base === frame.of[0] || base.type !== "fixed") return frame;
    return anchorFrame({ ...frame, of: [base] }) ?? frame;
  }
  const { body, site } = frame;
  const { rig } = staging.bodies[body]!;
  const declared = rig.rig.sites![site]!;
  const { on, surface } = declared;
  if (on.type !== "loose" || !declared.rolls) return frame;
  const matter = rig.rig.loose![rig.sites[site]!.loose]!;
  if (matter.type === "joints" || matter.type === "cord" || !matter.fixed.length ||
    matter.breaks !== undefined || matter.weaker?.length ||
    staging.statements?.some(({ statement, bodies }) =>
      statement.type === "cut" && statement.loose === on.id && bodies[0] === body)) return frame;
  const shape = AutoMovieGeometryLooseSiteOperations.followLooseSite(matter, on.points, [{ points: matter.rest.length / 3 }], on.rotation)[0];
  if (!shape) return frame;
  const slots = new Map<number, number>();
  shape.points.forEach((point, i) => slots.set(point, i));
  const places = new Float64Array(shape.rest.length);
  let link = -1;
  let relative: ReturnType<typeof AutoMovieGeometryRigidTransform.preparePoint> | undefined;
  for (const fixed of matter.fixed) {
    for (let i = 0; i < fixed.points.length; ++i) {
      const slot = slots.get(fixed.points[i]!);
      if (slot === undefined) continue;
      if (link < 0) link = rig.links.findIndex(({ id }) => id === fixed.link);
      if (link < 0 || rig.links[link]!.id !== fixed.link) return frame;
      slots.delete(fixed.points[i]!);
      if (fixed.at) places.set(fixed.at.subarray(3 * i, 3 * i + 3), 3 * slot);
      else {
        if (!relative) {
          const skip = new Uint8Array(rig.links.length).fill(1);
          for (let at = link; at >= 0 && skip[at]; at = rig.links[at]!.parent) skip[at] = 0;
          const { frames } = sweepFrames(rig, {
            body, root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
            values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
            velocity: null, rates: null,
          }, skip, false, false);
          relative = AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.inverse(linkFrame(frames, link)));
        }
        const index = 3 * fixed.points[i]!;
        const { x, y, z } = relative({
          x: matter.rest[index]!, y: matter.rest[index + 1]!, z: matter.rest[index + 2]!,
        });
        places[3 * slot] = x;
        places[3 * slot + 1] = y;
        places[3 * slot + 2] = z;
      }
    }
  }
  if (slots.size || link < 0) return frame;
  if (surface.type === "solid" && !rig.rig.links.find(({ id }) =>
    id === rig.links[link]!.id)?.solids.some(({ id }) => id === surface.solid)) return frame;
  const pin = AutoMovieGeometryLooseSiteOperations.placeLooseSite(shape, places, null, { rotation: AutoMovieGeometryQuaternion.identity() })?.at;
  if (!pin) return frame;
  const fixed: PinnedFrame = {
    type: "fixed", body, site, link, pin, transform: composePlaces(pin, frame.transform),
  };
  return fixed;
}
