import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IHostMode } from "../command/IHostMode";
import { assertHostMode } from "../command/assertHostMode";
import { readHostOption } from "../command/readHostOption";
import type { IPageHostOptions } from "../page/IPageHostOptions";
import { readPageBackend } from "../page/readPageBackend";
import { readPageTimeout } from "../page/readPageTimeout";
import { readSupersample } from "../page/readSupersample";
import { splitPageHostOptions } from "../page/splitPageHostOptions";
import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import { RENDER_MODES } from "./RENDER_MODES";
import { RENDER_OPTIONS } from "./RENDER_OPTIONS";
import { readRenderDraftOptions } from "./readRenderDraftOptions";
import { readTrackSeeds } from "./readTrackSeeds";

/**
 * Separate render host options from the production render request.
 *
 * A draft writes a clip and no record, so it reads every inspection key except
 * `pick`, whose answer is a record.
 *
 * @param values The command line, `--<name>` keys without their dashes.
 * @param inspection The inspection keys of the production's Render.
 * @throws For an option the mode does not read or a malformed value.
 */
export function readRenderOptions(
  values: ReadonlyMap<string, string>,
  inspection: readonly string[],
): IRenderCommandOptions {
  const { taken, request }: IPageHostOptions = splitPageHostOptions(
    values,
    RENDER_OPTIONS,
    "Render",
  );
  const draft: boolean = taken.has("draft");
  const mode: IHostMode = draft
    ? {
        ...RENDER_MODES.draft,
        request: [
          ...RENDER_MODES.draft.request,
          ...inspection.filter((key: string): boolean => key !== "pick"),
        ],
      }
    : RENDER_MODES.film;
  assertHostMode("Render", mode, RENDER_OPTIONS, values.keys());
  const module: string | undefined = taken.get("module");
  if (module === undefined)
    throw new Error(
      "Render needs --module <subject module>, the module whose subjects the draw page offers",
    );
  const backend: AutoMovieHostCaptureBackend = readPageBackend(
    taken.get("backend"),
    "Render",
  );
  const background: string = readHostOption(
    taken.get("background"),
    RENDER_OPTIONS,
    "background",
  );
  if (background !== "scene" && background !== "transparent")
    throw new Error(
      `Render --background "${background}" is not scene or transparent`,
    );
  const delivery: string | undefined = taken.get("delivery");
  if (delivery !== undefined && taken.has("background"))
    throw new Error("Render takes --delivery or --background, not both");
  const checkpointDir: string | undefined = taken.get("checkpoint-dir");
  const checkpointIdentity: string | undefined = taken.get(
    "checkpoint-identity",
  );
  let checkpoint: AutoMovieHostRender.ICheckpointRequest | null = null;
  if (checkpointIdentity !== undefined) {
    if (checkpointDir === undefined)
      throw new Error("Render --checkpoint-identity needs --checkpoint-dir");
    if (!/^[a-f0-9]{64}$/u.test(checkpointIdentity))
      throw new Error(
        "Render --checkpoint-identity needs 64 lowercase SHA-256 digits",
      );
    checkpoint = { directory: checkpointDir, identity: checkpointIdentity };
  } else if (checkpointDir !== undefined)
    checkpoint = { directory: checkpointDir };
  const track: string | undefined = taken.get("track");
  const landmarks: string | undefined = taken.get("landmarks");
  if (draft)
    request.set(
      "shade",
      readHostOption(taken.get("shade"), RENDER_OPTIONS, "shade"),
    );
  return {
    module,
    props: taken.get("props") ?? null,
    out: taken.get("out") ?? null,
    backend,
    timeout: readPageTimeout(taken.get("timeout-ms"), "Render"),
    ...readSupersample(taken.get("supersample")),
    request,
    background,
    ...(delivery === undefined ? {} : { delivery }),
    checkpoint,
    ...(track === undefined ? {} : { tracks: readTrackSeeds(track) }),
    ...(landmarks === undefined ? {} : { landmarks }),
    ...(taken.has("flow") ? { flow: true } : {}),
    ...(draft
      ? {
          draft: readRenderDraftOptions(
            taken.get("size"),
            taken.get("fps"),
            readHostOption(
              taken.get("slow-motion"),
              RENDER_OPTIONS,
              "slow-motion",
            ),
            taken.has("overlay"),
          ),
        }
      : {}),
  };
}
