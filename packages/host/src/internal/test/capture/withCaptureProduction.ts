import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

/**
 * Run against a temporary production whose installed Vite, Playwright and
 * Render are stand-ins, so the host loads, serves, launches and releases them
 * as it does the real ones.
 */
export async function withCaptureProduction(
  props: ICaptureProductionProps,
  run: (production: ICaptureProduction) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-capture-production-")),
  );
  function closing(name: string, failure: Error | undefined): () => Promise<void> {
    return async (): Promise<void> => {
      props.closed.push(name);
      if (failure !== undefined) throw failure;
    };
  }
  const installed: Readonly<Record<string, object>> = {
    vite: {
      loadConfigFromFile: async (): Promise<null> => null,
      createServer: async (): Promise<object> => ({
        listen: async (): Promise<void> => {},
        close: closing("server", props.server),
        environments: {
          client: {
            warmupRequest: async (): Promise<void> => {},
            moduleGraph: { getModuleByUrl: async (): Promise<undefined> => undefined },
          },
        },
      }),
    },
    "playwright-core": {
      chromium: {
        launch: async (): Promise<object> => ({
          version: (): string => "123",
          newPage: props.newPage,
          close: closing("browser", props.browser),
        }),
      },
    },
    "@automovie/render": props.render ?? {},
  };
  try {
    await fs.mkdir(path.join(root, "src"));
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(
      path.join(root, "src", "index.ts"),
      "export const subjects = [];\n",
    );
    const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
    for (const [name, exports] of Object.entries(installed)) {
      const folder: string = path.join(root, "node_modules", name);
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(
        path.join(folder, "package.json"),
        JSON.stringify({ name, version: "1.0.0", main: "index.js" }),
      );
      await fs.writeFile(path.join(folder, "index.js"), "module.exports = {};\n");
      // The host's own loading answers with this same module object.
      Object.assign(load(name) as object, exports);
    }
    await run({ root, module: path.join("src", "index.ts") });
  } finally {
    await fs.rm(root, { recursive: true });
  }
}

/** What the installed stand-ins do. */
interface ICaptureProductionProps {
  /** Receives `browser` and `server` as each is closed. */
  readonly closed: string[];

  /** Opens a page of the launched browser. */
  readonly newPage: () => Promise<object>;

  /** The exports of the installed Render; none when absent. */
  readonly render?: object;

  /** What closing the browser fails with; it closes when absent. */
  readonly browser?: Error;

  /** What closing the page server fails with; it closes when absent. */
  readonly server?: Error;
}

/** The production that stands while a case runs. */
interface ICaptureProduction {
  readonly root: string;

  /** The subject module, relative to the root. */
  readonly module: string;
}
