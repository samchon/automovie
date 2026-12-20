import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { HumanPopulation } from "../population/HumanPopulation";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";

export type ICaptureStage = Omit<IMotionFeatureCase, "promises" | "solids">;

/** Keep each actor's original registration paired with its own measurements. */
function captureBody(
  body: IMotionFeatureCase.IPerformer["body"],
  location: ICaptureStage["location"],
): IAutoMovieHumanInput {
  if (typeof body !== "string") return body;
  const end = HumanPopulation.ENDS.find((person) => person.name === body);
  if (end === undefined) throw new Error(`Unknown population body ${body}`);
  return { type: "human", id: body, location, parameters: HumanPopulation.params(end) };
}

/** Bind the authored tracks to their survey subjects without playing them. */
export function capturePerformance(
  { name, seed, performers, composition, ...stage }: ICaptureStage,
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
    performers: performers.map(({ subject: id, at, yaw, body, ...profile }) => {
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
      };
    }),
  };
  if (!ids.length) throw new Error("A capture requires a performer.");
  return { source, bodies };
}

/** Capture only the displayed polygon placements from this performance. */
export function captureFigure(
  compiler: AutoMovieCompiler,
  reader: IAutoMoviePerformanceReader,
  id: string,
  body: IAutoMovieHumanInput,
): IMotionCaptureCase.IPerformer {
  const bones = requireValue(compiler.model.product(body, { type: "polygonBind" }));
  const profile = requireValue(compiler.model.product(body, { type: "profile" }));
  return {
    id, body: { bones, profile },
    pose(filmSecond) {
      const actor = requireValue(reader.read({ filmSecond })).performers.find((row) => row.id === id);
      if (!actor?.polygon) throw new Error(`Missing polygon placements for ${id}.`);
      const compression = actor.motion?.pose.compression;
      return { posed: [...actor.polygon], ...(compression === undefined ? {} : { compression }) };
    },
  };
}

export function requireValue<T, E extends IAutoMovieError, F>(result: IAutoMovieResult<T, E, F>): T {
  if (!result.success) throw new AggregateError([...result.errors, ...(result.warnings ?? [])], JSON.stringify(result.errors));
  return result.value;
}
