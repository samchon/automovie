import { type FileHandle, open, realpath, stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import type { Plugin, ViteDevServer } from "vite";

import { readErrorCode } from "../file/readErrorCode";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";

/**
 * Serve files of this production to its own page, on one route that takes the
 * project path as its one `asset` parameter.
 *
 * A request from another origin or for a path that is hidden, reserved, inside
 * `node_modules` or outside the project, also through a link, is answered 403
 * before the file is opened, and a missing file 404. `send` then decides over the
 * opened file. Its status is 403 until it sets another.
 *
 * @param props.root The project folder.
 * @param props.port The port of the page server, which the request must name.
 * @param props.admit Whether the path is one that the route gives, asked before
 *   the file is looked for. Every other path is answered 403. Omitted, the route
 *   gives any path inside the project.
 * @param props.send Checks the opened file and sends it. The handle closes after it.
 */
export function createProjectFilePlugin(props: {
  readonly name: string;
  readonly route: string;
  readonly root: string;
  readonly port: number;
  readonly admit?: (
    asset: string,
    query: URLSearchParams,
    server: ViteDevServer,
  ) => Promise<boolean>;
  readonly send: (
    handle: FileHandle,
    query: URLSearchParams,
    res: ServerResponse,
  ) => Promise<void>;
}): Plugin {
  async function serve(
    server: ViteDevServer,
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const url: string = req.url ?? "";
    const query: URLSearchParams = new URLSearchParams(url.slice(url.indexOf("?")));
    const [asset, ...others]: string[] = query.getAll("asset");
    res.statusCode = 403;
    if (
      req.method !== "GET" ||
      req.headers.host !== `127.0.0.1:${props.port}` ||
      req.headers["sec-fetch-site"] !== "same-origin" ||
      !/^\/?\?/u.test(url) ||
      others.length !== 0 ||
      !asset ||
      !admitted(asset) ||
      (props.admit !== undefined && !(await props.admit(asset, query, server)))
    ) {
      res.end();
      return;
    }
    const base: string = await realpath(props.root);
    const file: string = await realpath(path.resolve(base, asset));
    if (
      !isProductionCheckPathWithin(base, file) ||
      !admitted(path.relative(base, file).split(path.sep).join("/")) ||
      !(await stat(file)).isFile()
    ) {
      res.end();
      return;
    }
    const handle: FileHandle = await open(file, "r");
    try {
      await props.send(handle, query, res);
    } finally {
      await handle.close();
    }
  }
  return {
    name: props.name,
    configureServer(server): void {
      server.middlewares.use(props.route, (req, res): void => {
        void serve(server, req, res).catch((error: unknown): void => {
          if (res.headersSent || res.destroyed) {
            res.destroy();
            return;
          }
          const code: string | undefined = readErrorCode(error);
          res.statusCode = code === "ENOENT" || code === "ENOTDIR" ? 404 : 500;
          res.end();
        });
      });
    },
  };
}

function admitted(asset: string): boolean {
  return !/[\\:\0]/u.test(asset) && asset.split("/").every(
    (part) => part !== "" && !part.startsWith(".") &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(part) &&
      !/^node_modules$/iu.test(part) && !/[. ]$/u.test(part),
  );
}
