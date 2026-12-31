import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieRenderVideo } from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { hashBytes } from "../file/hashBytes";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IRenderInputs } from "./IRenderInputs";
import { createRenderIdentityReader } from "./createRenderIdentityReader";
import { finishRender } from "./finishRender";
import { loadPlateRenderer } from "./loadPlateRenderer";
import { renderDeliveryFailure } from "./renderDeliveryFailure";
import { renderVideoImplementation } from "./renderVideoImplementation";

/** Mount the SDK's fixed plate placement without evaluating a subject module. */
export async function renderPlateVideo(
  input: AutoMovieHostRender.IPlateVideoInput,
  run: AutoMovieHostFfmpeg.IRun | undefined,
): ReturnType<typeof renderVideoImplementation> {
  try {
    return await deliver(input, run);
  } catch (cause) {
    return { success: false, value: null, errors: [renderDeliveryFailure("mount", cause)] };
  }
}

async function deliver(
  input: AutoMovieHostRender.IPlateVideoInput,
  run: AutoMovieHostFfmpeg.IRun | undefined,
): ReturnType<typeof renderVideoImplementation> {
  const { subject, production, width, height, out, ffmpeg, background, signal, observe, eventSound } = input;
  const root: string = path.resolve(input.root);
  const folder: string | undefined = input.checkpoint?.directory;
  if (folder?.trim() === "") throw new Error("Render checkpoint directory is blank");
  const plates: Readonly<Record<string, string>> = Object.freeze(structuredClone(input.plates));
  const delivery = structuredClone(input.delivery);
  const props = { width, height, plates, eventSound };
  const digest = (value: unknown): string => hashBytes(AutoMovieCompiler.encode(value));
  signal?.throwIfAborted();
  const directory: string = await fs.realpath(root);
  const loaded = loadPlateRenderer(root, folder !== undefined);
  const render = loaded.render;
  const mount: typeof AutoMovieRenderVideo.mountPlates = render.AutoMovieRenderVideo.mountPlates;
  const renderer: AutoMovieHostRender.IRenderVideoRenderer = {
    AutoMovieRenderDelivery: render.AutoMovieRenderDelivery,
    AutoMovieRenderMp4SrgbColour: render.AutoMovieRenderMp4SrgbColour,
    ...(render.createAutoMovieLoudnessMeter && {
      createAutoMovieLoudnessMeter: render.createAutoMovieLoudnessMeter,
    }),
    AutoMovieRenderVideo: { renderDrawnVideo: render.AutoMovieRenderVideo.renderDrawnVideo },
  };
  const measure = createRenderIdentityReader({
    root,
    env: {},
    includeSdk: true,
    runtime: loaded.files,
    outputs: [folder, out].filter((file): file is string => file !== undefined),
  });
  const initial: IRenderInputs | undefined = folder === undefined ? undefined : await measure();
  const files: Set<string> = new Set(Object.values(plates));
  for (const file of files) {
    if (/[\\:\0]/u.test(file) || file.split("/").some((part) => !part || part === "." || part === ".."))
      throw new Error(`Invalid plate path "${file}".`);
    const actual: string = await fs.realpath(path.join(directory, file));
    if (!isProductionCheckPathWithin(directory, actual) ||
        path.relative(directory, actual).split(path.sep).join("/") !== file)
      throw new Error(`The film plate must resolve to its own production path: ${file}`);
  }
  async function readAsset(file: string): Promise<Uint8Array> {
    const location: string = path.resolve(directory, file);
    const relative: string = path.relative(directory, location).split(path.sep).join("/");
    if (!isProductionCheckPathWithin(directory, location) ||
        await fs.realpath(location) !== location)
      throw new Error(`The delivery asset changed path: ${file}`);
    const bytes: Buffer = await fs.readFile(location, { signal });
    if (initial !== undefined && hashBytes(bytes) !== initial.files.get(relative))
      throw new Error(`The delivery asset changed during rendering: ${file}`);
    return bytes;
  }
  function read(file: string): Promise<Uint8Array> {
    if (!files.has(file)) throw new Error(`Unknown plate: ${file}`);
    return readAsset(file);
  }
  const session = mount(subject, production, width, height, plates, read, eventSound);
  const draw = session.frame;
  let closing: Promise<void> | undefined;
  const active = (): boolean => closing === undefined && session.frame === draw && loaded.attached();
  const close = (): Promise<void> => {
    closing ??= session.close();
    return closing;
  };
  return finishRender(async () => {
    let inputs: IRenderInputs | undefined;
    let checkpoint: AutoMovieHostRender.ICheckpoint | undefined;
    if (initial && folder !== undefined) {
      const source: string = digest(session.subject);
      const rendererIdentity: string = digest([
        session.backend, process.platform, process.arch, process.versions,
        initial.sdk, loaded.identity,
      ]);
      const identity: string = digest([initial.identity, rendererIdentity, source, props]);
      let changed: boolean = false;
      inputs = {
        ...initial,
        identity,
        environment: loaded.identity === null ? null : rendererIdentity,
        mounted: { subject: source, backend: session.backend, depth: false, active },
        read: readAsset,
        // These bytes can be read only via read() for the selected occurrence.
        // Every other production file remains in the common dependency set.
        projectedAssets: files,
        current: async (): Promise<boolean> => {
          if (changed) return false;
          const latest: IRenderInputs = await measure();
          if (latest.identity !== initial.identity || latest.sdk !== initial.sdk ||
              latest.generation !== initial.generation || !loaded.current() ||
              mount !== render.AutoMovieRenderVideo.mountPlates ||
              source !== digest(session.subject)) changed = true;
          return !changed;
        },
      };
      checkpoint = {
        identity,
        rendererIdentity,
        directory: path.join(folder, digest([identity, subject, delivery, background]).slice(0, 16)),
      };
    }
    return renderVideoImplementation({
      root, subject, props, ffmpeg,
      host: { render: renderer, session: async () => {
        if (!active()) throw new Error("The film plate mount changed.");
        return { ...session, subject: structuredClone(session.subject), close };
      } },
      ...(out === undefined ? {} : { out }),
      ...(signal === undefined ? {} : { signal }),
      ...(delivery === undefined ? {} : { delivery }),
      ...(background === undefined ? {} : { background }),
      ...(observe === undefined ? {} : { observe }),
      ...(checkpoint === undefined ? {} : { checkpoint }),
    }, run, undefined, inputs);
  }, [{ path: "plates.close", release: async () => {
    // A replay can borrow every picture without opening a session.
    if (closing === undefined) await close();
  } }]);
}
