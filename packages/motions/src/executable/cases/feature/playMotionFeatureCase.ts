import type { AutoMovieCompiler } from "@automovie/compiler";

import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieBodyMeasure, IAutoMovieVector3 } from "@automovie/interface";

import { captureBody } from "../captureBody";
import { capturePerformance } from "../capturePerformance";
import { requireValue } from "../requireValue";
import { takeValue } from "../takeValue";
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
    const { promises: _promises, drawn: _drawn, solids, placement, fitted, ...blocking } = feature;
    const rig = placement?.rig;
    const entry = rig ? compiler.open(blocking.name) : compiler;
    if (placement && rig) requireValue(entry.replace([placement.model]));
    if (placement) {
      const { model, site } = placement;
      const reader = takeValue(entry.model.prepare(model, { tables: ["site"], sites: [site] }));
      const { frame } = requireValue(reader.read({
        type: "site", id: site, state: {}, placement: placement.frame ?? AutoMovieGeometryTransform.identity(),
      }));
      Object.assign(blocking, placement.place(frame.translation));
      if (placement.continueWith) {
        if (blocking.composition === undefined || !("subject" in blocking.composition)) throw new Error("A pickup requires one track.");
        blocking.composition = placement.continueWith(blocking.composition, frame.translation);
      }
    }
    const measured = measuring(compiler, blocking);
    const { solids: placed, ...fit } = fitted?.(measured(blocking.performers[0]!.subject)) ?? {};
    Object.assign(blocking, fit);
    const { composition } = blocking;
    if (composition === undefined) throw new Error(`${blocking.name} plays nothing.`);
    const { source, bodies } = capturePerformance({
      ...blocking, composition, performers: spaced(blocking.performers, measured),
    });
    return {
      measured,
      source: rig ? { ...source, performers: [...source.performers, rig] } : source,
      bodies,
      solids: placed ?? solids,
      entry,
    };
  }
}

/** Measure a person of the case once, by the compiler. */
function measuring(
  compiler: AutoMovieCompiler,
  { location, performers }: Pick<IMotionFeatureCase, "location" | "performers">,
): (subject: string) => IAutoMovieBodyMeasure {
  const measures: Map<string, IAutoMovieBodyMeasure> = new Map();
  return (subject) => {
    const known = measures.get(subject);
    if (known !== undefined) return known;
    const person = performers.find((row) => row.subject === subject);
    if (person === undefined) throw new Error(`A length is measured on ${subject}, who is not in the case.`);
    const found = takeValue(compiler.model.product(captureBody(person.body, location), { type: "measure" }));
    measures.set(subject, found);
    return found;
  };
}

/** Set each person on their mark, with the shares of a measured body. */
function spaced(
  performers: IMotionFeatureCase["performers"],
  measure: (subject: string) => IAutoMovieBodyMeasure,
): capturePerformance.IStage["performers"] {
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
