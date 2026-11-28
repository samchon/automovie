import type {
  IAutoMovieCaptureRecord,
  IAutoMovieRetainedWorldRootComparison as Root,
} from "@automovie/interface";

/*
 * Decode a capture record's retained world root from parsed JSON text read from
 * disk. The fields are untyped until each is narrowed here; JSON numbers are
 * never NaN or infinite, so only their domain (positive rates, nonnegative
 * times, an integer entry index) is checked.
 */
export function readStoredWorldRoot(
  value: Fields,
  comparison: IAutoMovieCaptureRecord.IComparison,
): Root.IAdmittedRecord | null {
  const subject: Fields | undefined = fields(value.subject);
  const source: unknown = fields(value.section)?.worldRoot;
  const admitted: Root.ISource | null | undefined =
    source === undefined ? undefined : readSource(source);
  const cue: Root.ICue | null | undefined =
    value.playedCue === undefined ? undefined : readCue(value.playedCue);
  const files: unknown = value.files;
  if (
    subject === undefined ||
    typeof subject.name !== "string" ||
    subject.name.trim() === "" ||
    !positive(subject.fps) ||
    !positive(subject.durationSeconds) ||
    (value.video !== undefined && value.video !== null) ||
    !Array.isArray(files) ||
    admitted === null ||
    cue === null
  )
    return null;
  return {
    subject: subject.name,
    fps: subject.fps,
    durationSeconds: subject.durationSeconds,
    rows: comparison.rows,
    files,
    ...(admitted === undefined ? {} : { source: admitted }),
    ...(cue === undefined ? {} : { cue }),
  };
}

type Fields = Readonly<Record<string, unknown>>;

function readSource(value: unknown): Root.ISource | null {
  const source: Fields | undefined = fields(value);
  if (
    source === undefined ||
    typeof source.role !== "string" ||
    source.role.trim() === "" ||
    typeof source.entity !== "string" ||
    source.entity.trim() === "" ||
    typeof source.rootPath !== "string" ||
    !digest(source.worldFrameSha256) ||
    !digest(source.manifestSha256)
  )
    return null;
  return {
    role: source.role,
    entity: source.entity,
    rootPath: source.rootPath,
    worldFrameSha256: source.worldFrameSha256,
    manifestSha256: source.manifestSha256,
  };
}

const KINDS: ReadonlySet<string> = new Set([
  "contact",
  "hit",
  "grab",
  "release",
  "attach",
  "detach",
  "fall",
] satisfies Root.ICue["kind"][]);
const SOURCES: ReadonlySet<string> = new Set([
  "collisionSolver",
  "scriptedCue",
  "sampledProximity",
  "impactOutput",
] satisfies Root.ICue["source"][]);

function readCue(value: unknown): Root.ICue | null {
  const cue: Fields | undefined = fields(value);
  if (
    cue === undefined ||
    typeof cue.id !== "string" ||
    cue.id.trim() === "" ||
    typeof cue.shot !== "string" ||
    cue.shot.trim() === "" ||
    typeof cue.entry !== "number" ||
    !Number.isSafeInteger(cue.entry) ||
    cue.entry < 0 ||
    (cue.actor !== null && typeof cue.actor !== "string") ||
    typeof cue.kind !== "string" ||
    !KINDS.has(cue.kind) ||
    typeof cue.source !== "string" ||
    !SOURCES.has(cue.source) ||
    typeof cue.shotTime !== "number" ||
    cue.shotTime < 0 ||
    cue.time !== cue.shotTime ||
    typeof cue.globalTime !== "number" ||
    cue.globalTime < 0
  )
    return null;
  return {
    id: cue.id,
    shot: cue.shot,
    entry: cue.entry,
    actor: cue.actor,
    kind: cue.kind as Root.ICue["kind"],
    source: cue.source as Root.ICue["source"],
    shotTime: cue.shotTime,
    globalTime: cue.globalTime,
  };
}

function fields(value: unknown): Fields | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Fields)
    : undefined;
}

function digest(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function positive(value: unknown): value is number {
  return typeof value === "number" && value > 0;
}
