import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { crossing } from "./crossing";
import { incomingRelease } from "./incomingRelease";

export const release: Motion["audit"]["release"] = (reader, request) => {
  const { interaction } = request;
  const interactions = reader.interactions;
  let event: (typeof interactions)[number] | undefined;
  let matchCount = 0;
  for (let i = 0; i < interactions.length; ++i) {
    const row = interactions[i]!;
    if (row.id === interaction && row.kind === "release") {
      event = row;
      if (++matchCount > 1) break;
    }
  }
  if (matchCount !== 1 || !event?.velocity || event.filmSecond < reader.interval.start ||
      !(event.filmSecond < reader.interval.end))
    return motionFailure("motion.release", "reference", interaction, "a unique retained release with velocity",
      "The release is missing, ambiguous or outside playback.");
  const { x, y, z } = event.velocity;
  const speed = Math.hypot(x, y, z);
  if (!(speed > 0 &&
    Number.isFinite(speed))) return motionFailure("motion.release", "range", interaction,
    "a finite positive launch speed", "The launch has no representable direction or speed.");
  const elevation = Math.atan2(y, Math.hypot(x, z)) * (180 / Math.PI);
  let result: Motion.IRelease = { speed, elevation };
  if (request.crossing || request.incoming) {
    const path = retainedPropsOf(reader)?.releases?.get(interaction);
    const launch = path?.launch;
    if (
      !path ||
      !launch?.sphere ||
      !launch.rotation ||
      launch.prop !== event.object
    )
      return motionFailure("motion.release", "reference", interaction, "a retained sphere and release pose",
        "The displayed sphere centre cannot be established.");
    const { centre } = launch.sphere;
    if (request.crossing) {
      if (path.dragSpeedBound !== undefined)
        return motionFailure("motion.release", "service", interaction, "a gravity-only first leg",
          "Air resistance changes horizontal velocity.", ["crossing"]);
      const origin = Rigid.preparePoint({ position: launch.point, rotation: launch.rotation })(
        centre,
      );
      const elapsed = crossing(origin, event.velocity, request.crossing);
      if (elapsed === null || event.filmSecond + elapsed <= event.filmSecond ||
          event.filmSecond + elapsed > Math.min(path.end, reader.interval.end))
        return motionFailure("motion.release", "range", interaction, "a positive crossing on the first free leg",
          "The requested vertical plane is not crossed within the retained free trajectory.", ["crossing"]);
      result = { ...result, crossing: elapsed };
    }
    if (request.incoming) {
      const incoming = incomingRelease(
        reader,
        launch.prop,
        centre,
        event.filmSecond,
        request.incoming,
      );
      if (!incoming) return motionFailure("motion.release", "reference", interaction,
        "three distinct incoming observations under one grip and a covered prediction time",
        "The displayed trajectory cannot establish the requested incoming measurement.", ["incoming"]);
      result = { ...result, incoming };
    }
  }
  return { success: true, value: result };
};
