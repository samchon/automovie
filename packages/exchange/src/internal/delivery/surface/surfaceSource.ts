import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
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
import { bindSurfaceMotion } from "./bindSurfaceMotion";
import { captureSurface } from "./captureSurface";
import { sameRecord } from "./sameRecord";

/**
 * Bind sampled surfaces without reading any of them until acquisition.
 *
 * Acquisition tells what is wrong with a surface through its callback and goes on with
 * what it can write. It returns null for another subject or revision, for a spent budget
 * and when no surface is left.
 */
export function surfaceSource(
  props: AutoMovieExport.ISurfaces,
): IAutoMovieExportSource {
  const { model: id, revision, second } = props;
  const faults: IAutoMovieExportError[] = [];
  const ids: Set<string> = new Set(
    props.surfaces.map(
      (surface: AutoMovieExport.ISurface): string => surface.id,
    ),
  );
  const used: Set<string> = new Set();
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  const surfaces: AutoMovieExport.ISurface[] = [];
  for (const surface of props.surfaces) {
    const { interval } = surface;
    // The length of a distant interval can overflow.
    if (
      interval.start > interval.end ||
      interval.end - interval.start === Infinity
    ) {
      faults.push(
        exportError(
          "interval",
          "surfaces",
          surface.id,
          "A first second and a later or equal last one.",
          `The surface is recorded from ${interval.start} to ${interval.end}. The delivery goes without it.`,
          "State the recorded interval of the surface.",
        ),
      );
      continue;
    }
    let name: string = surface.id;
    if (!name.trim() || used.has(name)) {
      name = distinct(name.trim() || "surface", ids);
      faults.push(
        exportError(
          "identity",
          "surfaces",
          surface.id,
          "A distinct name for each surface.",
          `The identifier is blank or repeats. The surface is written as "${name}".`,
          "Name each surface once.",
        ),
      );
    }
    used.add(name);
    let material: IAutoMovieMaterial = structuredClone(surface.material);
    const prior: IAutoMovieMaterial | undefined = materials.get(material.id);
    if (prior && !sameRecord(prior, material)) {
      const given: string = material.id;
      material = { ...material, id: distinct(given, materials) };
      faults.push(exportError("identity", "material", given, "One definition per material.",
        `Two surfaces give different materials the same identifier. The one of "${name}" is written as "${material.id}".`,
        "Use distinct identifiers."));
    }
    materials.set(material.id, material);
    surfaces.push({
      ...surface,
      id: name,
      material,
      sample: (time: number): AutoMovieExport.ISurfaceSample | null =>
        surface.sample(time),
    });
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
    for (const fault of faults) tell(structuredClone(fault));
    if (!surfaces.length)
      return refuse(exportError("interval", "surfaces", second, "One or more surfaces.",
        "Nothing is left to write.", "Select surfaces and a recorded second."));
    const { evaluation } = input;
    // Admission tells another clip and a time past the end, and settles them the same way.
    const spans: readonly Omit<IAutoMovieExportClips.IClip, "name">[] =
      evaluation.type === "clips"
        ? evaluation.clips
            .filter((span: IAutoMovieExportClips.IClip): boolean => span.id === props.clip)
            .map((
              span: IAutoMovieExportClips.IClip,
            ): IAutoMovieExportClips.IClip => ({
              ...span,
              start: Math.max(0, span.start),
              end: Math.min(span.end, duration),
            }))
            .filter(({ start, end }: IAutoMovieExportClips.IClip): boolean => start < end)
        : evaluation.type === "snapshot" && evaluation.clip === props.clip
          ? [Math.min(Math.max(0, evaluation.seconds), duration)].map(
              (time: number): Omit<IAutoMovieExportClips.IClip, "name"> => ({ id: evaluation.clip, start: time, end: time }),
            )
          : [];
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
    const names: Set<string> = new Set([...ids, ...used]);
    const film: ReturnType<typeof AutoMovieCompiler.statelessFilm> =
      AutoMovieCompiler.statelessFilm();
    for (const surface of surfaces) {
      const { interval } = surface;
      const opening: number = interval.start - origin;
      const closing: number = interval.end - origin;
      if (first < opening || last > closing)
        tell(exportError("interval", "evaluation", surface.id,
          `Seconds from ${interval.start} to ${interval.end} of the recorded surface.`,
          "The surface is read outside its recorded interval. It keeps its nearest recorded shape there.",
          "Shorten the clip or record the surface longer."));
      const own: number[] = ends.map((time: number): number =>
        time >= opening ? Math.min(time, closing) : opening,
      );
      // The recorded second itself is read, since the sum of a difference may round.
      const recorded: Map<number, number> = new Map(
        [interval.start, interval.end, second, ...surface.times].map(
          (time: number): [number, number] => [time - origin, time],
        ),
      );
      const between: number[] = surface.times
        .map((time: number): number => time - origin)
        .filter((time: number): boolean =>
          time > Math.max(first, opening) && time < Math.min(last, closing));
      const seconds: Map<number, number> = new Map(
        [...own, ...between]
          .sort((a: number, b: number): number => a - b)
          .map((time: number): [number, number] => [
            time,
            recorded.get(time) ?? origin + time,
          ]),
      );
      const lost: IAutoMovieExportOutcome[] = [];
      const captured: ISurfaceMoment[][] | null =
        captureSurface(surface, seconds, charge, lost, tell);
      if (captured === null) return null;
      if (captured.length === 0) continue;
      let from: number = -Infinity;
      for (const [order, moments] of captured.entries()) {
        const following: ISurfaceMoment | undefined = captured[order + 1]?.[0];
        let until: number = Infinity;
        if (following) {
          const last: number = moments.at(-1)!.time;
          const starts: number[] = spans
            .filter(({ start, end }): boolean => start < following.time && end > last)
            .map(({ start }): number => start);
          const chosen: number | null = film.placeSurfaceSwitch(
            last,
            following.time,
            starts,
          );
          if (chosen === null) {
            const start: number = starts[0] ?? 0;
            until = Math.max(from, start + Math.fround(following.time - start));
            tell(exportError("interval", "surfaces", surface.id,
              `A 32-bit second of the clip between ${last} and ${following.time}.`,
              `The connections of the surface change there, and the clip cannot store the jump. It is written at ${until}.`,
              "Start the clip at a second with a short binary fraction, or record the change farther apart."));
          } else until = chosen;
        }
        const motion: IAutoMovieCompilerFilm.ISurfaceMotion =
          film.simplifySurfaceMotion(
            moments.map(
              ({ time, mesh }: ISurfaceMoment): IAutoMovieCompilerFilm.ISurfaceMoment => ({
                time,
                positions: mesh.positions,
                normals: mesh.normals,
              }),
            ),
            tolerance(input),
          );
        let part: string = surface.id;
        for (let n: number = order + 1; order > 0 && names.has(part); ++n)
          part = `${surface.id}#${n}`;
        names.add(part);
        const path: readonly string[] = ["model", id, "part", part];
        const bound = bindSurfaceMotion(
          motion.kept.map((index: number): ISurfaceMoment => moments[index]!),
          path,
        );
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
            times: [...new Set([start, end])].filter(
              (time: number): boolean => Math.abs(time) !== Infinity,
            ),
          });
          samplers.push(
            (
              time: number,
              side: "before" | "at" | "after",
            ): readonly number[] => {
              const shown: boolean = side === "before"
                ? time > start && time <= end
                : time >= start && time < end;
              return shown ? [1, 1, 1] : [0, 0, 0];
            },
          );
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
      const moving: boolean = evaluation.type === "clips" && spans.length > 0;
      outcomes.push(
        ...lost.filter(({ feature }): boolean => !moving || feature !== "animation"),
      );
      if (
        !moving &&
        surface.times.length > 1 &&
        !lost.some((
        { feature },
      ): boolean => feature === "animation")
      )
        outcomes.push({
          source: ["surface", surface.id], feature: "animation", status: "unsupported", destination: null,
          evidence: [{ type: "unknown", metric: null, reason: "One second omits the recorded motion of the surface." }],
        });
    }
    if (model.parts.length === 0) return null;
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
            sample: (
              seconds: number,
              side: "before" | "at" | "after",
            ): readonly (readonly number[])[] =>
              samplers.map((sample): readonly number[] => sample(seconds, side)),
          }],
      outcomes,
      release(): void {},
    };

    function tell(error: IAutoMovieExportError): void {
      reject?.(error);
    }

    function refuse(error: IAutoMovieExportError): null {
      tell(error);
      return null;
    }

    function charge(bytes: number): boolean {
      captureBytes += bytes;
      if (captureBytes <= input.limits.captureBytes) return true;
      tell(
        exportError(
          "capacity",
          "captureBytes",
          captureBytes,
          "A bounded capture.",
          "The arrays of the surfaces exceed the capture budget.",
          "Reduce the selection or the interval, or increase the capture budget.",
        ),
      );
      return false;
    }
  }

  function distinct(
    wanted: string,
    taken: ReadonlySet<string> | ReadonlyMap<string, unknown>,
  ): string {
    let name: string = wanted;
    for (let n: number = 2; taken.has(name) || used.has(name); ++n)
      name = `${wanted}#${n}`;
    return name;
  }
}

/** A dropped sample may lie as far from the drawn motion as the request accepts. */
function tolerance(
  { budgets, surfaceTolerance }: IAutoMovieExportOptions,
): number {
  return budgets.find(
    ({ feature, metric }: IAutoMovieExportOptions.IBudget): boolean =>
      feature === "morph" && metric === "position-m",
  )?.maximum ?? surfaceTolerance ?? 0;
}
