import type { AutoMovieHostCaptureBackend } from "../../capture/AutoMovieHostCaptureBackend";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IHostOption } from "../command/IHostOption";
import { readHostOption } from "../command/readHostOption";
import type { IPageHostOptions } from "../page/IPageHostOptions";
import { readPageBackend } from "../page/readPageBackend";
import { readPageTimeout } from "../page/readPageTimeout";
import { readSupersample } from "../page/readSupersample";
import { splitPageHostOptions } from "../page/splitPageHostOptions";
import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import { RENDER_DRAFT_OPTIONS } from "./RENDER_DRAFT_OPTIONS";

import { RENDER_OPTIONS } from "./RENDER_OPTIONS";
import { readRenderDraftOptions } from "./readRenderDraftOptions";
import { readTrackSeeds } from "./readTrackSeeds";

/** Separate render host options from the production render request. */
export function readRenderOptions(
  values: ReadonlyMap<string, string>,
): IRenderCommandOptions {
  const { taken, request }: IPageHostOptions = splitPageHostOptions(
    values,
    [...RENDER_OPTIONS, ...RENDER_DRAFT_OPTIONS],
    "Render",
  );
  const draft: boolean = taken.has("draft");
  const draftOnly: string | undefined = RENDER_DRAFT_OPTIONS.find(
    (option: IHostOption): boolean => taken.has(option.name),
  )?.name;
  if (!draft && draftOnly !== undefined)
    throw new Error(`Render --${draftOnly} needs --draft`);
  if (draft) {
    const unsupported: string | undefined = [
      "background",
      "checkpoint-dir",
      "checkpoint-identity",
      "flow",
      "passes",
      "pick",
      "rate",
      "track",
    ].find((key: string): boolean => values.has(key));
    if (unsupported !== undefined)
      throw new Error(`Render --draft does not take --${unsupported}`);
  }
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
  const checkpointDir: string | undefined = taken.get("checkpoint-dir");
  const checkpointIdentity: string | undefined = taken.get(
    "checkpoint-identity",
  );
  let checkpoint: AutoMovieHostRender.ICheckpointRequest | null = null;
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
  const track: string | undefined = taken.get("track");
  if (draft) {
    request.set(
      "rate",
      readHostOption(taken.get("fps"), RENDER_DRAFT_OPTIONS, "fps"),
    );
    if (!request.has("shade")) request.set("shade", "clay");
  }
  return {
    module,
    props: taken.get("props") ?? null,
    out: taken.get("out") ?? null,
    backend,
    timeout: readPageTimeout(taken.get("timeout-ms"), "Render"),
    ...readSupersample(taken.get("supersample")),
    request,
    background,
    checkpoint,
    ...(track === undefined ? {} : { tracks: readTrackSeeds(track) }),
    ...(taken.has("flow") ? { flow: true } : {}),
    ...(draft
      ? {
          draft: readRenderDraftOptions(
            readHostOption(taken.get("size"), RENDER_DRAFT_OPTIONS, "size"),
            readHostOption(
              taken.get("slow-motion"),
              RENDER_DRAFT_OPTIONS,
              "slow-motion",
            ),
            taken.has("overlay"),
          ),
        }
      : {}),
  };
}
