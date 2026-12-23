import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { captureBody } from "./captureBody";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";

export namespace capturePerformance {
  export interface IStage extends Omit<IMotionFeatureCase, "promises" | "solids" | "placement" | "performers" | "composition" | "fitted"> {
    /** One track per participant, in any order. */
    composition: NonNullable<IMotionFeatureCase["composition"]>;

    /** Each person on a mark of world metres; `playMotionFeatureCase` measures the others. */
    performers: readonly Omit<IMotionFeatureCase.IPerformer, "spaced">[];
  }
}

/** Bind the authored tracks to their survey subjects without playing them. */
export function capturePerformance(
  { name, seed, performers, composition, ...stage }: capturePerformance.IStage,
): { source: IAutoMovieMotionPerformance; bodies: ReadonlyMap<string, IAutoMovieHumanInput> } {
  const bodies = new Map<string, IAutoMovieHumanInput>();
  const tracks: readonly AutoMovieMotionHumanChainCore[] =
    "subject" in composition ? [composition] : composition;
  const ids = performers.map(({ subject }) => subject);
  if (tracks.some((track) => !ids.includes(track.subject)))
    throw new Error("A track names an undeclared performer.");
  const rotate = AutoMovieGeometryQuaternion.prepareFromEuler();
  const source: IAutoMovieMotionPerformance = {
    ...stage, id: name, type: "performance",
    performers: performers.map(({ subject: id, at, yaw, body, layers, face, ...profile }) => {
      const matches = tracks.filter((track) => track.subject === id);
      if (matches.length !== 1) throw new Error(`Expected one track for ${id}.`);
      const subject = captureBody(body, stage.location);
      bodies.set(id, subject);
      return {
        id, location: stage.location, seed: seed ?? name,
        source: {
          type: "spawn", subject,
          frame: {
            position: at ?? { x: 0, y: 0, z: 0 },
            rotation: rotate({ x: 0, y: yaw ?? 0, z: 0, order: "XYZ" }),
          },
        },
        profile: { proficiency: { type: "level", level: "trained" }, ...profile },
        actions: matches[0]!.actions,
        ...(layers && { layers }),
        ...(face && { face }),
      };
    }),
  };
  if (!ids.length) throw new Error("A capture requires a performer.");
  return { source, bodies };
}
