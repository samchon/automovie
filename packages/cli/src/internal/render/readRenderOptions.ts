import type { AutoMovieCliRenderTypes } from "../../render/AutoMovieCliRenderTypes";
import { readPageBackend } from "../page/readPageBackend";
import { readPageTimeout } from "../page/readPageTimeout";
import { splitPageHostOptions } from "../page/splitPageHostOptions";
import { RENDER_OPTIONS } from "./RENDER_OPTIONS";

/** Separate render host options from the production render request. */
export function readRenderOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieCliRenderTypes.Options {
  const { taken, request }: ReturnType<typeof splitPageHostOptions> =
    splitPageHostOptions(values, RENDER_OPTIONS, "Render");
  const module: string | undefined = taken.get("module");
  if (module === undefined)
    throw new Error(
      "Render needs --module <subject module>, the module whose subjects the draw page offers",
    );
  const backend: ReturnType<typeof readPageBackend> = readPageBackend(
    taken.get("backend"),
    "Render",
  );
  const background: string = taken.get("background") ?? "scene";
  if (background !== "scene" && background !== "transparent")
    throw new Error(
      `Render --background "${background}" is not scene or transparent`,
    );
  const checkpointDir: string | undefined = taken.get("checkpoint-dir");
  const checkpointIdentity: string | undefined = taken.get(
    "checkpoint-identity",
  );
  let checkpoint: AutoMovieCliRenderTypes.ICheckpointRequest | null = null;
  if (checkpointDir !== undefined && checkpointIdentity !== undefined) {
    if (!/^[a-f0-9]{64}$/u.test(checkpointIdentity))
      throw new Error(
        "Render --checkpoint-identity needs 64 lowercase SHA-256 digits",
      );
    checkpoint = { directory: checkpointDir, identity: checkpointIdentity };
  } else if (checkpointDir !== undefined || checkpointIdentity !== undefined)
    throw new Error(
      "Render needs --checkpoint-dir and --checkpoint-identity together",
    );
  const rawJobs: string | undefined = taken.get("jobs");
  let jobs: number = 1;
  if (rawJobs !== undefined) {
    if (!/^[1-9]\d*$/u.test(rawJobs))
      throw new Error(`Render --jobs "${rawJobs}" must be a positive integer`);
    jobs = Number(rawJobs);
    if (!Number.isSafeInteger(jobs) || jobs < 1)
      throw new Error(`Render --jobs "${rawJobs}" must be a positive integer`);
  }
  return {
    module,
    props: taken.get("props") ?? null,
    out: taken.get("out") ?? null,
    backend,
    timeout: readPageTimeout(taken.get("timeout-ms")),
    request,
    background,
    checkpoint,
    jobs,
  };
}
