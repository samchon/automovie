import type { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieGeometryTransform } from "@automovie/geometry";

import { capturePerformance } from "../capturePerformance";
import { requireValue } from "../requireValue";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { prepareMotionFeaturePoint } from "./prepareMotionFeaturePoint";

/** The caller keeps the compiler open through the last displayed sample. */
export function playMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
  stage = playMotionFeatureCase.stage(compiler, feature),
): ReturnType<AutoMovieCompiler["motion"]["author"]["prepare"]> {
  const { source } = stage;
  const ids = [...stage.bodies.keys()];
  return stage.entry.motion.author.prepare(source, {
    shapes: ids, keypoints: ids, polygon: ids,
    ...(feature.promises.some((promise) => promise.type === "refuse") ? {} : { mass: ids }),
    frames: prepareMotionFeaturePoint.sites(feature.promises, ids[0]!),
  });
}

/** The same actor declarations supply playback and capture products. */
export namespace playMotionFeatureCase {
  export function stage(compiler: AutoMovieCompiler, feature: IMotionFeatureCase) {
    const { promises: _promises, solids, placement, ...blocking } = feature;
    const rig = placement?.rig;
    const entry = rig ? compiler.open(blocking.name) : compiler;
    if (placement && rig) requireValue(entry.replace([placement.model]));
    if (placement) {
      const { model, site } = placement;
      const reader = requireValue(entry.model.prepare(model, { tables: ["site"], sites: [site] }));
      const { frame } = requireValue(reader.read({
        type: "site", id: site, state: {}, placement: placement.frame ?? AutoMovieGeometryTransform.identity(),
      }));
      Object.assign(blocking, placement.place(frame.translation));
      if (placement.continueWith) {
        if (!("subject" in blocking.composition)) throw new Error("A pickup requires one track.");
        blocking.composition = placement.continueWith(blocking.composition, frame.translation);
      }
    }
    const { source, bodies } = capturePerformance(blocking);
    return {
      source: rig ? { ...source, performers: [...source.performers, rig] } : source,
      bodies,
      solids,
      entry,
    };
  }
}
