import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { HumanPopulation } from "../../population/HumanPopulation";
import { featureSites } from "./prepareMotionFeaturePoint";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** Resolve the survey subject once for both placement and capture products. */
export function featureBodies(feature: IMotionFeatureCase): IAutoMovieHumanInput[] {
  return feature.performers.map(({ body }) => {
    const end = HumanPopulation.ENDS.find((person) => person.name === body);
    if (end === undefined) throw new Error(`Unknown population body ${body}`);
    return { type: "human", id: body, location: feature.location, parameters: HumanPopulation.params(end) };
  });
}

/** The caller keeps the compiler open through the last displayed sample. */
export function playMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
  bodies: readonly IAutoMovieHumanInput[] = featureBodies(feature),
): ReturnType<AutoMovieCompiler["motion"]["prepare"]> {
  const { name, seed, performers, composition, promises: _promises, solids: _solids, ...stage } = feature;
  const tracks: readonly AutoMovieMotionHumanChainCore[] =
    "subject" in composition ? [composition] : composition;
  const ids = performers.map(({ subject }) => subject);
  if (tracks.some((track) => !ids.includes(track.subject)))
    throw new Error("A track names an undeclared performer.");
  const rotate = AutoMovieGeometryQuaternion.prepareFromEuler();
  const source: IAutoMovieMotionPerformance = {
    ...stage, id: name, type: "performance",
    performers: performers.map(({ subject: id, at, yaw, body: _body, ...profile }, index) => {
      const matches = tracks.filter((track) => track.subject === id);
      if (matches.length !== 1) throw new Error(`Expected one track for ${id}.`);
      return {
        id, location: stage.location, seed: seed ?? name,
        source: {
          type: "spawn", subject: bodies[index]!,
          frame: {
            position: at ?? { x: 0, y: 0, z: 0 },
            rotation: rotate({ x: 0, y: yaw ?? 0, z: 0, order: "XYZ" }),
          },
        },
        profile: { proficiency: { type: "level", level: "trained" }, ...profile },
        actions: matches[0]!.actions,
      };
    }),
  };
  if (!ids.length) throw new Error("A feature requires a performer.");
  return compiler.motion.prepare(source, {
    shapes: ids, keypoints: ids, polygon: ids, frames: featureSites(feature.promises, ids[0]!),
  });
}
