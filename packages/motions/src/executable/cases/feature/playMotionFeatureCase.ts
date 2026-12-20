import type { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieGeometryTransform } from "@automovie/geometry";

import { capturePerformance, requireValue } from "../capturePerformance";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { featureSites } from "./prepareMotionFeaturePoint";

/** The caller keeps the compiler open through the last displayed sample. */
export function playMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
  stage = stageMotionFeatureCase(compiler, feature),
): ReturnType<AutoMovieCompiler["motion"]["prepare"]> {
  const { source } = stage;
  const ids = [...stage.bodies.keys()];
  return stage.entry.motion.prepare(source, {
    shapes: ids, keypoints: ids, polygon: ids,
    ...(feature.promises.some((promise) => promise.type === "refuse") ? {} : { mass: ids }),
    frames: featureSites(feature.promises, ids[0]!),
  });
}

/** The same actor declarations supply playback and capture products. */
export function stageMotionFeatureCase(compiler: AutoMovieCompiler, feature: IMotionFeatureCase) {
  const { promises: _promises, solids, placement, ...stage } = feature;
  const rig = placement?.rig;
  const entry = rig ? compiler.open(stage.name) : compiler;
  if (placement && rig) requireValue(entry.replace([placement.model]));
  if (placement) {
    const { model, site } = placement;
    const reader = requireValue(entry.model.prepare(model, { tables: ["site"], sites: [site] }));
    const { frame } = requireValue(reader.read({
      type: "site", id: site, state: {}, placement: placement.frame ?? AutoMovieGeometryTransform.identity(),
    }));
    Object.assign(stage, placement.place(frame.translation));
    if (placement.continueWith) {
      if (!("subject" in stage.composition)) throw new Error("A pickup requires one track.");
      stage.composition = placement.continueWith(stage.composition, frame.translation);
    }
  }
  const { source, bodies } = capturePerformance(stage);
  return {
    source: rig ? { ...source, performers: [...source.performers, rig] } : source,
    bodies,
    solids,
    entry,
  };
}
