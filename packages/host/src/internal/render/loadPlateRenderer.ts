import type { AutoMovieRenderVideo } from "@automovie/render";
import { createHash, randomUUID } from "node:crypto";
import { createRequire, registerHooks } from "node:module";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { hashText } from "../file/hashText";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";

interface IPlateRenderer extends AutoMovieHostRender.IRenderVideoRenderer {
  readonly AutoMovieRenderVideo: AutoMovieHostRender.IRenderVideoDraw &
    Pick<typeof AutoMovieRenderVideo, "mountPlates">;
}

interface ILoadedRenderer {
  readonly render: IPlateRenderer;
  readonly identity: string | null;
  readonly files: readonly string[];
  attached(): boolean;
  current(): boolean;
}

/**
 * Bind the page-free renderer to the installed entry and its actual dependency
 * graph. A new file on disk does not replace a module already loaded by Node.
 */
export function loadPlateRenderer(root: string, tracked: boolean): ILoadedRenderer {
  if (!tracked)
    return {
      render: loadProductionDependency<IPlateRenderer>(root, "@automovie/render"),
      identity: null, files: [], attached: () => true, current: () => true,
    };
  const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const entry: string = load.resolve("@automovie/render");
  const observed: Map<string, string> = new Map();
  const hooks = registerHooks({
    load(url, context, next) {
      const result = next(url, context);
      const bytes = result.source;
      if (url.startsWith("file:") && bytes !== null && bytes !== undefined)
        observed.set(fileURLToPath(url), createHash("sha256")
          .update(bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes)
          .digest("hex"));
      return result;
    },
  });
  let render: IPlateRenderer;
  try {
    render = loadProductionDependency<IPlateRenderer>(root, "@automovie/render");
  } finally {
    hooks.deregister();
  }
  const rootModule = load.cache[entry];
  const video = render.AutoMovieRenderVideo;
  const mount = video.mountPlates;
  const draw = video.renderDrawnVideo;
  function attached(): boolean {
    return load.cache[entry] === rootModule && rootModule?.exports === render &&
      render.AutoMovieRenderVideo === video && video.mountPlates === mount &&
      video.renderDrawnVideo === draw;
  }
  for (const [file, record] of loadedSources)
    if (record.module.deref() !== load.cache[file] || !load.cache[file])
      loadedSources.delete(file);
  const modules = new Set<NodeJS.Module>();
  if (rootModule) modules.add(rootModule);
  const graph: [string, string, string[]][] = [];
  let complete: boolean = rootModule !== undefined;
  for (const module of modules) {
    if (!module.filename || !Array.isArray(module.children)) {
      complete = false;
      continue;
    }
    const file: string = module.filename;
    const edges: string[] = [];
    for (const child of module.children) {
      modules.add(child);
      edges.push(child.filename);
    }
    const seen: string | undefined = observed.get(file);
    let bound: IModuleSource | undefined = loadedSources.get(file);
    if (bound === undefined || bound.module.deref() !== module) {
      // A shared SDK dependency can already be in Node's cache. Its bytes on
      // disk need not be what ran. Confine reuse to this exact loaded instance.
      bound = {
        module: new WeakRef(module),
        identity: seen ?? randomUUID(),
        ...(file === entry && seen !== undefined ? {
          mount: new WeakRef(mount),
          draw: new WeakRef(draw),
        } : {}),
      };
      loadedSources.set(file, bound);
    }
    if (file === entry && (bound.mount?.deref() !== mount || bound.draw?.deref() !== draw))
      complete = false;
    graph.push([file, bound.identity, edges]);
  }
  return {
    render,
    identity: complete ? hashText(JSON.stringify(graph)) : null,
    files: graph.map(([file]) => file),
    attached,
    current: (): boolean =>
      attached() && load.resolve("@automovie/render") === entry &&
      graph.every(([file, identity, edges]) => {
        const module = load.cache[file];
        const known: IModuleSource | undefined = loadedSources.get(file);
        return module !== undefined && known !== undefined && known.module.deref() === module &&
          known.identity === identity && edges.length === module.children.length &&
          edges.every((edge, i) => module.children[i]!.filename === edge);
      }),
  };
}

// Mirror Node's module cache only. A replacement entry gets its own observation.
const loadedSources: Map<string, IModuleSource> = new Map();

interface IModuleSource {
  readonly module: WeakRef<NodeJS.Module>;
  readonly identity: string;
  readonly mount?: WeakRef<typeof AutoMovieRenderVideo.mountPlates>;
  readonly draw?: WeakRef<AutoMovieHostRender.IRenderVideoDraw["renderDrawnVideo"]>;
}
