import type { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieBodyMeasure, IAutoMovieVector3 } from "@automovie/interface";

import { captureBody } from "../captureBody";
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
    const { source, bodies } = capturePerformance({
      ...blocking, performers: spaced(compiler, blocking),
    });
    return {
      source: rig ? { ...source, performers: [...source.performers, rig] } : source,
      bodies,
      solids,
      entry,
    };
  }
}

/** Set each person on their mark, with the shares of a body measured by the compiler. */
function spaced(
  compiler: AutoMovieCompiler,
  { location, performers }: Pick<IMotionFeatureCase, "location" | "performers">,
): capturePerformance.IStage["performers"] {
  const measures: Map<string, IAutoMovieBodyMeasure> = new Map();
  function measure(subject: string): IAutoMovieBodyMeasure {
    const known = measures.get(subject);
    if (known !== undefined) return known;
    const person = performers.find((row) => row.subject === subject);
    if (person === undefined) throw new Error(`A mark is measured on ${subject}, who is not in the case.`);
    const found = requireValue(compiler.model.product(captureBody(person.body, location), { type: "measure" }));
    measures.set(subject, found);
    return found;
  }
  return performers.map(({ spaced: lengths, ...performer }) => {
    if (lengths === undefined) return performer;
    const at: IAutoMovieVector3 = { ...(performer.at ?? { x: 0, y: 0, z: 0 }) };
    for (const axis of ["x", "y", "z"] as const) {
      const length = lengths[axis];
      if (length === undefined) continue;
      at[axis] += length.metres ?? 0;
      for (const [name, share] of Object.entries(length.shares ?? {}))
        at[axis] += share * measure(length.person ?? performers[0]!.subject)[name as keyof IAutoMovieBodyMeasure];
    }
    return { ...performer, at };
  });
}
