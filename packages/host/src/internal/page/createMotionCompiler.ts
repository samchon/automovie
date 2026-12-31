import {
  AutoMovieCompiler,
  type IAutoMovieCompilerBundle,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
import type * as Esbuild from "esbuild";
import { createRequire } from "node:module";
import * as path from "node:path";
import { types } from "node:util";

import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IMotionCompiler } from "./IMotionCompiler";
import type { IPreparedValue } from "./IPreparedValue";
import { loadCompilerBundle } from "./loadCompilerBundle";
import { readPreparedValue } from "./readPreparedValue";
import { writePreparedValue } from "./writePreparedValue";

/**
 * Follow the compiler that a production resolves, and keep its sessions while its bytes stay.
 *
 * Its digest and input files are stored under the identity of the SDK, the version of the
 * bundler and the place of the production, all of which decide the bundle. A process that finds
 * them bundles the compiler only when a module needs it, and evaluates it only then. Whoever
 * uses it asks one call after the other. A storage that fails gives a line and costs the
 * bundle once more.
 *
 * @param sdkIdentity Reads the present identity of the SDK.
 * @param production Digest of the production's sources behind an entry.
 */
export function createMotionCompiler(props: {
  readonly root: string;
  readonly sdkIdentity: () => Promise<string>;
  readonly storage: IAutoMovieCompilerStorage;
  readonly production: (entry: string) => string;
  readonly write?: (line: string) => void;
}): IMotionCompiler {
  const { root, sdkIdentity, storage, production, write = console.error } = props;
  let known: IKnownCompiler | undefined;
  /** The bundle of `known`, until it is loaded. */
  let bytes: Uint8Array | null = null;
  let loaded: { readonly compilerDigest: string; readonly compiler: AutoMovieCompiler } | undefined;

  function resolve(): string {
    return createRequire(path.join(root, "package.json")).resolve(
      "@automovie/compiler",
    );
  }

  async function bundle(identity: string): Promise<IKnownCompiler> {
    const esbuild: typeof Esbuild = loadProductionDependency(root, "esbuild");
    let inputs: readonly string[] = [];
    const refreshed: Awaited<ReturnType<typeof AutoMovieCompiler.refresh>> =
      await AutoMovieCompiler.refresh(identity, async (): Promise<Uint8Array> => {
        const output: Esbuild.BuildResult<{ write: false; metafile: true }> = await esbuild.build({
          absWorkingDir: root, entryPoints: [resolve()], bundle: true, write: false,
          platform: "node", format: "cjs", metafile: true, logLevel: "silent",
        });
        inputs = Object.keys(output.metafile.inputs).map((
          file: string,
        ): string => path.resolve(root, file));
        return output.outputFiles[0]!.contents;
      });
    if (!refreshed.success)
      throw new Error(JSON.stringify(refreshed.errors), { cause: refreshed.errors });
    const built: IAutoMovieCompilerBundle = refreshed.value;
    bytes = built.bytes;
    return { identity, compilerDigest: built.compilerDigest, inputs };
  }

  /** Take the stored digest of this SDK, or bundle it and store the digest. */
  async function find(identity: string): Promise<IKnownCompiler> {
    const { version }: typeof Esbuild = loadProductionDependency(
      root,
      "esbuild",
    );
    const address: string = "motion-compiler:" +
      JSON.stringify([identity, version, root, resolve()]);
    let stored: IAutoMovieCompilerStorage.IStored | null = null;
    try {
      stored = await storage.read(address);
      if (stored) {
        const kept: IPreparedValue | null = readPreparedValue(stored.bytes, address);
        if (kept) return AutoMovieCompiler.decode(kept.payload) as IKnownCompiler;
        write(`The stored compiler digest for ${identity} is damaged and is computed again.`);
      }
    } catch (error) {
      write(
        `The stored digest of the compiler could not be read: ${String(error)}`,
      );
      if (stored === null) return bundle(identity);
    }
    const built: IKnownCompiler = await bundle(identity);
    // An edit during the build would lie under the identity of the files before it.
    if ((await sdkIdentity()) === identity)
      try {
        await storage.store({
          address,
          expected: stored?.generation ?? null,
          bytes: writePreparedValue({
            address,
            lines: [],
            payload: AutoMovieCompiler.encode(built),
          }),
        });
      } catch (error) {
        write(
          `The digest of the compiler could not be stored: ${String(error)}`,
        );
      }
    return built;
  }

  return {
    async identify() {
      const identity: string = await sdkIdentity();
      if (known?.identity !== identity) {
        bytes = null;
        known = await find(identity);
      }
      return { program: programOf(known), inputs: known.inputs };
    },
    async load() {
      if (
        loaded === undefined || loaded.compilerDigest !== known!.compilerDigest
      ) {
        if (bytes === null) known = await bundle(known!.identity);
        const { compilerDigest }: IKnownCompiler = known!;
        if (loaded?.compilerDigest !== compilerDigest) {
          const SDK: typeof AutoMovieCompiler = loadCompilerBundle(
            resolve(),
            bytes!,
          );
          const compiler: AutoMovieCompiler = new SDK({
            brands: types,
            identity: (entry: string): IAutoMovieCompilerStorage.IIdentity => ({
              productionDigest: production(entry),
              compilerDigest,
              runtime: process.version,
              platform: process.platform,
              architecture: process.arch,
            }),
          });
          loaded?.compiler.close();
          loaded = { compilerDigest, compiler };
        }
      }
      bytes = null;
      const { compiler } = loaded;
      return {
        program: programOf(known!),
        open: (entry: string): AutoMovieCompiler => compiler.open(entry),
      };
    },
    close(): void {
      loaded?.compiler.close();
      loaded = undefined;
      known = undefined;
      bytes = null;
    },
  };
}

/** What a bundle of the compiler gave. */
interface IKnownCompiler {
  readonly identity: string;
  readonly compilerDigest: string;
  readonly inputs: readonly string[];
}

function programOf({ compilerDigest }: IKnownCompiler): string {
  return JSON.stringify([
    compilerDigest,
    process.version,
    process.platform,
    process.arch,
  ]);
}
