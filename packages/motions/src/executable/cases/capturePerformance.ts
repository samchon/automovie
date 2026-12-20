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
import { HumanPopulationAnchors } from "../population/HumanPopulationAnchors";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";

export type ICaptureStage = Omit<IMotionFeatureCase, "promises" | "solids" | "placement">;

/** Keep each actor's original registration paired with its own measurements. */
export function captureBody(
  body: IMotionFeatureCase.IPerformer["body"],
  location: ICaptureStage["location"],
): IAutoMovieHumanInput {
  if (typeof body !== "string") return body;
  const end = HumanPopulation.ENDS.find((person) => person.name === body);
  if (end === undefined) throw new Error(`Unknown population body ${body}`);
  // The boundary generator estimates these tapes from other measures. In
  // particular, flexed forearm girth cannot supply a relaxed circumference.
  const parameters = HumanPopulation.params(end);
  for (const field of HumanPopulationAnchors.ANCHORED)
    delete parameters.body.anatomy[field];
  return { type: "human", id: body, location, parameters };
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

/** Keep the motion findings when a required display product is unavailable. */
export function captureFigures(
  compiler: AutoMovieCompiler,
  reader: IAutoMoviePerformanceReader,
  bodies: ReadonlyMap<string, IAutoMovieHumanInput>,
  capture: Omit<IMotionCaptureCase, "performers">,
): IMotionCaptureCase {
  const diagnostics = [...(capture.diagnostics ?? [])];
  const performers: IMotionCaptureCase.IPerformer[] = [];
  const missing: string[] = [];
  for (const [id, body] of bodies) {
    const bones = compiler.model.product(body, { type: "polygonBind" });
    const profile = compiler.model.product(body, { type: "profile" });
    for (const product of [bones, profile]) {
      if (!product.success) diagnostics.push(...product.errors);
      diagnostics.push(...(product.warnings ?? []));
    }
    if (!bones.success) missing.push(`${id}.polygonBind`);
    if (!profile.success) missing.push(`${id}.profile`);
    if (!bones.success || !profile.success) continue;
    performers.push({
      id, body: { bones: bones.value, profile: profile.value },
      pose(filmSecond) {
        const actor = requireValue(reader.read({ filmSecond })).performers.find((row) => row.id === id);
        if (!actor?.polygon) throw new Error(`Missing polygon placements for ${id}.`);
        const compression = actor.motion?.pose.compression;
        return { posed: [...actor.polygon], ...(compression === undefined ? {} : { compression }) };
      },
    });
  }
  if (missing.length)
    return {
      name: capture.name, times: [], performers: [], diagnostics,
      verdicts: [
        ...(capture.verdicts ?? []),
        { name: "display products", passed: false, detail: missing.join(", ") },
      ],
    };
  return { ...capture, performers, diagnostics };
}

export function requireValue<T, E extends IAutoMovieError, F>(result: IAutoMovieResult<T, E, F>): T {
  if (!result.success) throw new AggregateError([...result.errors, ...(result.warnings ?? [])], JSON.stringify(result.errors));
  return result.value;
}
