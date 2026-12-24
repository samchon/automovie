import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieSolverWitness,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRequest as Request,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { installPerformance } from "../performance/installPerformance";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { rigsOf, type IRig } from "../performance/retainedRigs";
import { articulatedTracks } from "./articulatedTracks";
import { bindRecording } from "./bindRecording";
import { decodePhysicalArchive } from "./physicalArchive";
import { publishSimulation } from "./publishSimulation";
import { recordingSchedule } from "./recordingSchedule";

export function installRecording(
  request: Request,
  prepare: ReturnType<ReturnType<typeof installPerformance>>["prepare"],
): Pick<Motion["query"], "record" | "replay"> & Pick<Motion["physics"], "encodeSimulation" | "decodeSimulation"> {
  function provenanceOf(
    source: Reader.ISource,
    reader: Reader,
    opening: Reader.ISample,
    schedule: Motion.ISchedule,
  ) {
    const declaration = selectDeclaration(source);
    const scope = declaration?.local
      ? request.with(declaration.local)
      : request;
    const hierarchy = expectedHierarchy(opening, rigsOf(reader));
    const discreteBinding = {
      version: RECORDING_PROVENANCE_VERSION,
      interval: reader.interval,
      hierarchy,
      actions: reader.actions.map((
        { performer, action, program, occurrence },
      ) =>
        ({ performer, action, program, occurrence })),
      cues: reader.cues,
      simulations: reader.simulations.map(({ window, duration }) => ({ window, duration })),
    };
    return scope.run(
      declaration ? { selection: declaration.selection } : {},
      (context) => {
        const inputs = declaration
          ? collectDeclarationProvenance(context, declaration.selection)
          : null;
        return {
          success: true as const,
          value: context.digest({ inputs, discreteBinding, schedule }),
        };
      },
    );
  }

  const record: Motion["query"]["record"] = (source, rates, demand) => {
    const result = prepare(source, demand, true);
    if (!result.success) return { ...result, value: null };
    if (!result.value)
      return motionFailure("motion.record", "service", null, "a prepared reader", "No reader.");
    const reader: Reader = result.value;
    const schedules: Motion.ISchedule[] = [];
    if (!rates.length) return motionFailure("motion.record", "range", 0,
      "one or more publication rates", "The rate list is empty.");
    for (const rate of rates) {
      const schedule = recordingSchedule(reader, rate);
      if (!schedule) return motionFailure("motion.record", "range", null,
        "a positive rational film rate", "The schedule is not representable.");
      schedules.push(schedule);
    }
    const samples: Map<number, Reader.ISample> = new Map();
    for (const schedule of schedules) for (
      const filmSecond of
      schedule.filmSeconds
    ) {
      if (samples.has(filmSecond)) continue;
      const sample = reader.read({ filmSecond });
      if (!sample.success) return sample;
      samples.set(filmSecond, sample.value);
    }
    const opening: Reader.ISample = samples.get(reader.interval.start)!;
    const terminal: Reader.ISample = samples.get(reader.interval.end)!;
    const rigs = rigsOf(reader);
    const decoded: Motion.IDecoded[] = [];
    for (const schedule of schedules) {
      const { rate, filmSeconds } = schedule;
      const tracks: Motion.ITrack[] = [];
      for (const [i, subject] of terminal.performers.entries()) {
        const rows: Reader.ISubject[] = [];
        for (const time of filmSeconds) {
          const row = samples.get(time)!.performers[i];
          if (row?.id !== subject.id) return motionFailure("motion.record", "reference", subject.id,
            "a continuous performer track", "The performer is missing from an interior sample.");
          rows.push(row);
        }
        const bound = articulatedTracks(
          rows,
          filmSeconds,
          rigs?.get(subject.id),
        );
        if (!bound) return motionFailure("motion.record", "reference", subject.id,
          "a continuous joint hierarchy", "The recorded set of bones changes in this schedule.");
        tracks.push(...bound);
      }
      const effects = new Array<Motion.IEffects>(filmSeconds.length);
      for (let i = 0; i < filmSeconds.length; ++i) {
        const filmSecond = filmSeconds[i]!;
        const frameEffects = samples.get(filmSecond)!.effects;
        effects[i] = {
          filmSecond,
          samples: frameEffects.length ? structuredClone(frameEffects) : [],
        };
      }
      const custody = reader.custody.length
        ? structuredClone(reader.custody)
        : [];
      const payload = normalizeZero({
        rate,
        tracks,
        effects,
        particles: [],
        custody,
      });
      const provenance = provenanceOf(source, reader, opening, schedule);
      if (!provenance.success) return { ...provenance, value: null };
      const payloadKey = request.run({}, (context) => ({
        success: true,
        value: context.digest(payload),
      }));
      if (!payloadKey.success) return { ...payloadKey, value: null };
      decoded.push({
        ...payload,
        source: `${provenance.value}/${payloadKey.value}`,
      });
    }
    const key = request.run({}, (context) => ({
      success: true,
      value: context.digest({
        version: RECORDING_PROVENANCE_VERSION,
        schedules,
        identities: decoded.map((item) => item.source),
      }),
    }));
    if (!key.success) return { ...key, value: null };
    return {
      success: true,
      value: { source: key.value, reader, schedules, terminal, decoded },
    };
  };
  return {
    record,
    replay(source, decoded) {
      const original = typeof source !== "string" && "reader" in source ? source : null;
      const previous = original?.decoded.find((item) => item.rate.numerator === decoded.rate.numerator &&
        item.rate.denominator === decoded.rate.denominator);
      if (original && !previous) return replayFailure(null, "a recorded rate", "This schedule was not requested.",
        { task: "rate" });
      const bound: Reader.ISource = original ? original.reader : source as Reader.ISource;
      const prepared = original ? { success: true as const, value: original.reader } : prepare(bound, undefined, true);
      if (!prepared.success) return replayFailure(null, "a bound recording", prepared.errors[0]!.reason,
        { task: "source" });
      const reader: Reader = prepared.value;
      const schedule = recordingSchedule(reader, decoded.rate);
      if (!schedule) return replayFailure(null, "a positive rational film rate", "The decoded rate is not representable.",
        { task: "rate" });
      const opening = reader.read({ filmSecond: reader.interval.start });
      if (!opening.success) return replayFailure(null, "a readable opening sample", opening.errors[0]!.reason,
        { task: "opening", filmSecond: reader.interval.start });
      const hierarchy = expectedHierarchy(opening.value, rigsOf(reader));
      const invalid = validateStructure(decoded, schedule, hierarchy);
      if (invalid) return invalid;
      const parts = typeof decoded.source === "string" ? decoded.source.split("/") : [];
      if (parts.length !== 2) return replayFailure(decoded.source ?? null,
        "a provenance and payload digest", "Decoded source identity is malformed.",
        { task: "source" });
      const [recordedProvenance, recordedPayload] = parts;
      if (previous && previous.source !== decoded.source)
        return replayFailure(decoded.source, previous.source, "Decoded playback differs from its bound recording.",
          { task: "source" });
      if (original) {
        const expectedRecording = request.run({}, (context) => ({
          success: true as const,
          value: context.digest({
            version: RECORDING_PROVENANCE_VERSION,
            schedules: original.schedules,
            identities: original.decoded.map((item) => item.source),
          }),
        }));
        if (!expectedRecording.success)
          return { ...expectedRecording, value: null };
        if (original.source !== expectedRecording.value)
          return replayFailure(original.source, expectedRecording.value,
            "Bound recording provenance digest is invalid.",
            { task: "source.provenance" });
      } else {
        const provenance = provenanceOf(bound, reader, opening.value, schedule);
        if (!provenance.success) return { ...provenance, value: null };
        if (recordedProvenance !== provenance.value)
          return replayFailure(decoded.source, provenance.value,
            "Decoded playback provenance differs from its bound source.",
            { task: "source.provenance" });
      }
      const payload = normalizeZero({
        rate: decoded.rate, tracks: decoded.tracks, effects: decoded.effects,
        particles: decoded.particles, custody: decoded.custody,
      });
      const payloadKey = request.run({}, (context) => ({ success: true, value: context.digest(payload) }));
      if (!payloadKey.success) return { ...payloadKey, value: null };
      if (recordedPayload !== payloadKey.value)
        return replayFailure(decoded.source, payloadKey.value,
          "Decoded playback payload integrity check failed.",
          { task: "source.payload" });
      const data = structuredClone(decoded);
      const playback = bindRecording(data, rigsOf(reader));
      return { success: true, value: preparePerformanceReader({ ...reader, custody: data.custody },
        reader.interval, (instant) => {
          const sample = reader.read(instant);
          if (!sample.success) return sample;
          return { success: true, value: playback(sample.value, instant.filmSecond) };
        }, reader, undefined, "replay") };
    },
    encodeSimulation(source, index, maximumBytes) {
      const prepared = prepare(source);
      if (!prepared.success) return { ...prepared, value: null };
      return publishSimulation(request, prepared.value, index, maximumBytes);
    },
    decodeSimulation(bytes, identity, limits) {
      const active = request.run<true, never>({}, () => ({ success: true, value: true }));
      if (!active.success) {
        const error = active.errors[0]!;
        return { success: false, value: null, errors: [{ ...error, kind: "stale" }] };
      }
      return decodePhysicalArchive(bytes, identity, limits);
    },
  };
}
const RECORDING_PROVENANCE_VERSION = "automovie-motion-recording/2";

const QUATERNION_NORM_TOLERANCE = 1e-3;

function normalizeZero<T>(value: T): T {
  if (typeof value === "number") return (value === 0 ? 0 : value) as T;
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    let out: unknown[] = value;
    for (let i = 0; i < value.length; ++i) {
      const item: unknown = value[i];
      const next: unknown = normalizeZero(item);
      if (!Object.is(next, item)) {
        if (out === value) out = value.slice();
        out[i] = next;
      }
    }
    return out as T;
  }
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value;
  const source = value as Record<string, unknown>;
  let target: Record<string, unknown> = source;
  for (const key in source) {
    if (!Object.hasOwn(source, key)) continue;
    const item: unknown = source[key];
    const next: unknown = normalizeZero(item);
    if (!Object.is(next, item)) {
      if (target === source) target = { ...source };
      target[key] = next;
    }
  }
  return target as T;
}

function selectDeclaration(
  source: Reader.ISource,
): { selection: IAutoMovieCompilerSelection<"performance">; local?: Performance } | null {
  if (typeof source === "string")
    return { selection: { target: "performance", id: source } };
  if ("read" in source) return null;
  if ("type" in source)
    return { selection: { target: "performance", id: source.id }, local: source };
  return { selection: source };
}

function collectDeclarationProvenance(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
): unknown {
  const root = context.member("performance", selection.id, selection.scope);
  if (!root) return null;
  const performanceDigest = root.digest?.() ?? context.digest([
    root.field("performers")?.value, root.field("props")?.value, root.field("gazes")?.value,
    root.field("cues")?.value, root.field("simulations")?.value, root.field("forces")?.value,
    root.field("groupContacts")?.value, root.field("environment")?.value,
  ]);
  const baseScope: IAutoMovieCompilerOwner[] = [
    ...(selection.scope ?? []),
    { type: "performance", id: selection.id },
  ];
  const seen: Set<string> = new Set();
  const references: [string, string, string | null][] = [];
  const referenceTargets: ReadonlySet<string> = new Set([
    "model",
    "supplied-model",
    "human",
    "environment",
    "program",
    "skin",
  ]);
  function visit(
    node: unknown,
    scope: readonly IAutoMovieCompilerOwner[],
  ): void {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, scope);
      return;
    }
    const record = node as Record<string, unknown>;
    if (record.type === "reference" && typeof record.target === "string"
        && typeof record.id === "string" && referenceTargets.has(record.target)) {
      const explicit = Array.isArray(record.scope)
        ? record.scope as readonly IAutoMovieCompilerOwner[]
        : undefined;
      const target = record.target as IAutoMovieDeclaration["type"];
      let resolvedScope: readonly IAutoMovieCompilerOwner[] = explicit ?? scope;
      if (!explicit) {
        const path = [...scope];
        while (path.length && !context.member(target, record.id, path))
          path.pop();
        resolvedScope = path;
      }
      const key = context.digest([target, record.id, resolvedScope]);
      if (!seen.has(key)) {
        seen.add(key);
        const member = context.member(target, record.id, resolvedScope);
        references.push([
          key,
          target,
          member?.digest?.() ?? (member ? member.id : null),
        ]);
      }
      return;
    }
    for (const value of Object.values(record)) visit(value, scope);
  }
  for (const field of [
    "performers",
    "props",
    "gazes",
    "cues",
    "simulations",
    "forces",
    "groupContacts",
    "environment",
  ] as const) {
    visit(root.field(field)?.value, baseScope);
  }
  references.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { performanceDigest, references };
}

function expectedHierarchy(
  opening: Reader.ISample,
  rigs?: ReadonlyMap<string, IRig>,
): readonly { readonly performer: string; readonly joints: readonly string[] }[] {
  return opening.performers.map((subject) => {
    const rig = rigs?.get(subject.id);
    const joints: string[] = ["root"];
    if (rig && subject.bones)
      for (const [joint] of rig.parents) joints.push(joint);
    return { performer: subject.id, joints };
  });
}

function replayFailure(
  value: string | number | null,
  expected: string,
  reason: string,
  witness: IAutoMovieSolverWitness,
) {
  return motionFailure(
    "motion.replay",
    "reference",
    value,
    expected,
    reason,
    undefined,
    {
      termination: "invalidInput",
      witness,
    },
  );
}

function validateFrame(
  frame: Frame | undefined,
  task: string,
  filmSecond: number,
): ReturnType<typeof replayFailure> | null {
  if (!frame || !frame.position || !frame.rotation)
    return replayFailure(task, "a rigid transform frame", "The recorded frame is missing position or rotation.",
      { task, filmSecond });
  const { rotation: r } = frame;
  const norm = Math.hypot(r.x, r.y, r.z, r.w);
  if (Math.abs(norm - 1) <= QUATERNION_NORM_TOLERANCE) return null;
  return replayFailure(
    task,
    "a unit quaternion",
    "The recorded rotation is not unit-normalized.",
    {
      task: `${task}.rotation`,
      filmSecond,
      measured: norm,
      bound: 1,
      unit: "norm",
    },
  );
}

function validateStructure(
  decoded: Motion.IDecoded,
  schedule: Motion.ISchedule,
  hierarchy: readonly { readonly performer: string; readonly joints: readonly string[] }[],
): ReturnType<typeof replayFailure> | null {
  const { filmSeconds } = schedule;
  if (decoded.effects.length !== filmSeconds.length)
    return replayFailure(decoded.effects.length, "matching effect schedule length",
      "Decoded effects length does not match the bound schedule.",
      { task: "effects.length", measured: decoded.effects.length, bound: filmSeconds.length, unit: "frames" });
  for (let i = 0; i < filmSeconds.length; ++i) {
    const actual = decoded.effects[i]?.filmSecond;
    if (actual !== filmSeconds[i])
      return replayFailure(actual ?? null, "matching effect timestamp",
        "Decoded effect timestamp differs from the bound schedule.",
        { task: `effects[${i}].filmSecond`, filmSecond: filmSeconds[i], measured: actual, bound: filmSeconds[i], unit: "s" });
  }
  const expectedTracks: { performer: string; joint: string }[] = [];
  for (const entry of hierarchy)
    for (const joint of entry.joints)
      expectedTracks.push({ performer: entry.performer, joint });
  if (decoded.tracks.length !== expectedTracks.length)
    return replayFailure(decoded.tracks.length, "matching track count",
      "Decoded track count does not match the bound performer hierarchy.",
      { task: "tracks.length", measured: decoded.tracks.length, bound: expectedTracks.length, unit: "tracks" });
  for (let index = 0; index < expectedTracks.length; ++index) {
    const track = decoded.tracks[index];
    const target = expectedTracks[index]!;
    const prefix = `tracks[${index}]`;
    if (
      !track ||
      track.performer !== target.performer ||
      track.joint !== target.joint
    )
      return replayFailure(track ? `${track.performer}/${track.joint}` : null,
        `${target.performer}/${target.joint}`, "Decoded track order or joint hierarchy differs from the bound rig.",
        { task: prefix });
    if (track.filmSeconds.length !== filmSeconds.length)
      return replayFailure(track.filmSeconds.length, "matching track schedule length",
        "Decoded track timestamp count differs from the bound schedule.",
        { task: `${prefix}.filmSeconds.length`, measured: track.filmSeconds.length, bound: filmSeconds.length, unit: "frames" });
    if (track.frames.length !== filmSeconds.length)
      return replayFailure(track.frames.length, "matching frame count",
        "Decoded track frame count differs from the bound schedule.",
        { task: `${prefix}.frames.length`, measured: track.frames.length, bound: filmSeconds.length, unit: "frames" });
    for (let i = 0; i < filmSeconds.length; ++i) {
      const t = track.filmSeconds[i];
      if (t !== filmSeconds[i])
        return replayFailure(t ?? null, "matching monotonic timestamp",
          "Decoded track timestamp differs from the bound schedule.",
          { task: `${prefix}.filmSeconds[${i}]`, filmSecond: filmSeconds[i], measured: t, bound: filmSeconds[i], unit: "s" });
      const bad = validateFrame(
        track.frames[i],
        `${prefix}.frames[${i}]`,
        filmSeconds[i]!,
      );
      if (bad) return bad;
    }
  }
  return null;
}
