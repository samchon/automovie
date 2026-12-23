import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieMaterial,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";
import type { ISurfaceMoment } from "./ISurfaceMoment";
import type { ISurfaceMotion } from "./ISurfaceMotion";
import { bindSurfaceMotion } from "./bindSurfaceMotion";
import { captureSurface } from "./captureSurface";
import { placeSurfaceSwitch } from "./placeSurfaceSwitch";
import { sameRecord } from "./sameRecord";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

/** Bind sampled surfaces without reading any of them until acquisition. */
export function surfaceSource(
  props: AutoMovieExport.ISurfaces,
  errors: IAutoMovieExportError[] = [],
): IAutoMovieExportSource {
  const { model: id, revision, surfaces, second } = props;
  if (!surfaces.length)
    errors.push(exportError("interval", "surfaces", second, "One or more surfaces.",
      "Nothing is selected.", "Select surfaces and a recorded second."));
  const ids: Set<string> = new Set();
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  for (const { id: name, material, interval } of surfaces) {
    const recorded: boolean = second >= interval.start && second <= interval.end;
    if (!name.trim() || ids.has(name) || !recorded)
      errors.push(exportError("binding", "surfaces", name, "Distinct surfaces recorded at the chosen second.",
        "The identifier repeats or the second lies outside the recorded interval.",
        "Name each surface once and choose a recorded second."));
    ids.add(name);
    const prior: IAutoMovieMaterial | undefined = materials.get(material.id);
    if (prior && !sameRecord(prior, material))
      errors.push(exportError("identity", "material", material.id, "One definition per material.",
        "Two surfaces give different materials the same identifier.", "Use distinct identifiers."));
    materials.set(material.id, structuredClone(material));
  }
  const origin: number = surfaces.reduce(
    (first: number, { interval }: AutoMovieExport.ISurface): number =>
      Math.min(first, interval.start),
    Infinity,
  );
  const duration: number = surfaces.reduce(
    (last: number, { interval }: AutoMovieExport.ISurface): number =>
      Math.max(last, interval.end - origin),
    0,
  );
  return { acquire };

  function acquire(
    input: IAutoMovieExportRequest,
    reject?: (error: IAutoMovieExportError) => void,
  ): IAutoMovieExportSource.IGeneration | null {
    if (input.type !== "model" || input.model !== id)
      return refuse(exportError("binding", input.type === "model" ? "model" : "type",
        input.type === "model" ? input.model : input.type, "The bound model.",
        "This source describes a different subject.", "Select the recorded surfaces as a model."));
    if (input.revision !== revision) return null;
    if (errors.length) {
      for (const error of errors) reject?.(structuredClone(error));
      return null;
    }
    const { evaluation } = input;
    const spans: readonly Omit<IAutoMovieExportClips.IClip, "name">[] =
      evaluation.type === "clips"
        ? evaluation.clips
        : evaluation.type === "snapshot"
          ? [{ id: evaluation.clip, start: evaluation.seconds, end: evaluation.seconds }]
          : [];
    for (const span of spans)
      if (span.id !== props.clip)
        return refuse(exportError("interval", "evaluation", span.id, "Rest evaluation or the clip of this source.",
          "The source names no such clip.", "Choose rest evaluation or name the clip when binding the source."));
    // One mesh serves all clips, so it carries every second that one of them reads.
    const ends: number[] = spans.length
      ? spans.flatMap(({ start, end }): number[] => [start, end])
      : [second - origin];
    const first: number = Math.min(...ends);
    const last: number = Math.max(...ends);
    const model: IAutoMovieModel = {
      id,
      name: null,
      origin: "generated",
      asset: null,
      body: null,
      skeleton: null,
      parts: [],
      materials: [...materials.values()],
      ...(props.images ? { images: [...props.images] } : {}),
    };
    const outcomes: IAutoMovieExportOutcome[] = [];
    const channels: IAutoMovieExportSource.IChannel[] = [];
    const samplers: ((
      seconds: number,
      side: "before" | "at" | "after",
    ) => readonly number[])[] = [];
    let captureBytes: number = 0;
    const names: Set<string> = new Set(ids);
    for (const surface of surfaces) {
      const { interval } = surface;
      const inside: boolean =
        first >= interval.start - origin && last <= interval.end - origin;
      if (!inside)
        return refuse(exportError("interval", "evaluation", surface.id,
          `Seconds from ${interval.start} to ${interval.end} of the recorded surface.`,
          "The clip reads the surface outside its recorded interval.", "Shorten the clip or record the surface longer."));
      // The recorded second itself is read, since the sum of a difference may round.
      const recorded: Map<number, number> = new Map(
        [interval.start, interval.end, second, ...surface.times].map(
          (time: number): [number, number] => [time - origin, time],
        ),
      );
      const between: number[] = surface.times
        .map((time: number): number => time - origin)
        .filter((time: number): boolean => time > first && time < last);
      const seconds: Map<number, number> = new Map(
        [...ends, ...between]
          .sort((a: number, b: number): number => a - b)
          .map((time: number): [number, number] => [
            time,
            recorded.get(time) ?? origin + time,
          ]),
      );
      const lost: IAutoMovieExportOutcome[] = [];
      const captured: ISurfaceMoment[][] | IAutoMovieExportError =
        captureSurface(surface, seconds, charge, lost);
      if (!Array.isArray(captured)) return refuse(captured);
      let from: number = -Infinity;
      for (const [order, moments] of captured.entries()) {
        const following: ISurfaceMoment | undefined = captured[order + 1]?.[0];
        let until: number = Infinity;
        if (following) {
          const last: number = moments.at(-1)!.time;
          const chosen: number | null = placeSurfaceSwitch(
            last,
            following.time,
            spans
              .filter(({ start, end }): boolean => start < following.time && end > last)
              .map(({ start }): number => start),
          );
          if (chosen === null)
            return refuse(exportError("interval", "surfaces", surface.id,
              `A 32-bit second of the clip between ${last} and ${following.time}.`,
              "The connections of the surface change there, and the clip cannot store the jump.",
              "Start the clip at a second with a short binary fraction, or record the change farther apart."));
          until = chosen;
        }
        const motion: ISurfaceMotion = simplifySurfaceMotion(moments, tolerance(input));
        let part: string = surface.id;
        for (let n: number = order + 1; order > 0 && names.has(part); ++n)
          part = `${surface.id}#${n}`;
        names.add(part);
        const path: readonly string[] = ["model", id, "part", part];
        const bound = bindSurfaceMotion(motion.kept, path);
        const mesh: number = model.parts.length;
        model.parts.push({
          id: part,
          name: surface.name,
          attachedBone: null,
          transform: null,
          material: surface.material.id,
          geometry: { type: "mesh", mesh: bound.mesh },
        });
        channels.push(bound.channel);
        samplers.push(bound.sample);
        if (captured.length > 1) {
          // glTF has no channel for visibility, so a scale of zero hides the other spans.
          const start: number = from;
          const end: number = until;
          channels.push({
            source: path,
            path: "scale",
            interpolation: "STEP",
            times: [start, end].filter((time: number): boolean => Math.abs(time) !== Infinity),
          });
          samplers.push((time: number, side: "before" | "at" | "after"): readonly number[] => {
            const shown: boolean = side === "before"
              ? time > start && time <= end
              : time >= start && time < end;
            return shown ? [1, 1, 1] : [0, 0, 0];
          });
        }
        if (motion.evidence.length)
          outcomes.push({
            source: ["surface", part], feature: "morph", status: "approximated",
            destination: { file: `scene.${input.target.format}`, pointer: `/meshes/${mesh}` },
            evidence: motion.evidence,
          });
        from = until;
      }
      // The clip itself carries the motion that a single second leaves out.
      const moving: boolean = evaluation.type === "clips";
      outcomes.push(
        ...lost.filter(({ feature }): boolean => !moving || feature !== "animation"),
      );
      if (!moving && surface.times.length > 1 && !lost.some(({ feature }): boolean => feature === "animation"))
        outcomes.push({
          source: ["surface", surface.id], feature: "animation", status: "unsupported", destination: null,
          evidence: [{ type: "unknown", metric: null, reason: "One second omits the recorded motion of the surface." }],
        });
    }
    return {
      revision,
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes,
      models: [model],
      scenes: [],
      resources: props.resources ?? [],
      production: null,
      clips: props.clip === undefined
        ? []
        : [{
            id: props.clip,
            duration,
            channels,
            sample: (seconds: number, side: "before" | "at" | "after"): readonly (readonly number[])[] =>
              samplers.map((sample): readonly number[] => sample(seconds, side)),
          }],
      outcomes,
      release(): void {},
    };

    function refuse(error: IAutoMovieExportError): null {
      reject?.(error);
      return null;
    }

    function charge(bytes: number): IAutoMovieExportError | null {
      captureBytes += bytes;
      return captureBytes > input.limits.captureBytes
        ? exportError("capacity", "captureBytes", captureBytes, "A bounded capture.",
            "The arrays of the surfaces exceed the capture budget.",
            "Reduce the selection or the interval, or increase the capture budget.")
        : null;
    }
  }
}

/** A dropped sample may lie as far from the drawn motion as the request accepts. */
function tolerance({ budgets }: IAutoMovieExportOptions): number {
  return budgets.find(
    ({ feature, metric }: IAutoMovieExportOptions.IBudget): boolean =>
      feature === "morph" && metric === "position-m",
  )?.maximum ?? 0;
}
