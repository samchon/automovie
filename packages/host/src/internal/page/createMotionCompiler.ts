import {
  AutoMovieCompiler,
  type IAutoMovieCompilerBundle,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
import { AutoMovieGeometryPicture, AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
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
 * Its digest, input files and executable bundle are stored under the identity of the SDK,
 * the version of the bundler, the place of the production and the runtime that loads it,
 * all of which decide the bundle. A process that finds them identifies the compiler without
 * bundling and loads the stored bundle without esbuild while its digest verifies. A storage
 * that fails gives a line and costs the bundle once more.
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

  function addresses(identity: string): {
    readonly digest: string;
    readonly bundle: string;
  } {
    const { version }: typeof Esbuild = loadProductionDependency(root, "esbuild");
    const key: readonly unknown[] = [
      identity,
      version,
      root,
      resolve(),
      process.version,
      process.platform,
      process.arch,
      BUNDLE_OPTIONS,
    ];
    return {
      digest: "motion-compiler:" + JSON.stringify(key),
      bundle: "motion-compiler-bundle:" + JSON.stringify(key),
    };
  }

  async function bundle(identity: string): Promise<IKnownCompiler> {
    const esbuild: typeof Esbuild = loadProductionDependency(root, "esbuild");
    let inputs: readonly string[] = [];
    const refreshed: Awaited<ReturnType<typeof AutoMovieCompiler.refresh>> =
      await AutoMovieCompiler.refresh(identity, async (): Promise<Uint8Array> => {
        const output: Esbuild.BuildResult<{ write: false; metafile: true }> = await esbuild.build({
          absWorkingDir: root, entryPoints: [resolve()], bundle: true, write: false,
          platform: "node", format: "cjs", target: "es2022", metafile: true, logLevel: "silent",
        });
        inputs = Object.keys(output.metafile.inputs).map((
          file: string,
        ): string => path.resolve(root, file));
        return output.outputFiles[0]!.contents;
      });
    if (!refreshed.success)
      throw new Error(JSON.stringify(refreshed.errors), { cause: refreshed.errors });
    const built: IAutoMovieCompilerBundle = refreshed.value;
    if (inputs.length === 0) throw new Error("Compiler build supplied no inputs.");
    bytes = built.bytes;
    return { identity, compilerDigest: built.compilerDigest, inputs };
  }

  /** Take the stored digest of this SDK, or bundle it and store the digest. */
  async function find(identity: string): Promise<IKnownCompiler> {
    const { digest: address } = addresses(identity);
    let stored: IAutoMovieCompilerStorage.IStored | null = null;
    try {
      stored = await storage.read(address);
      if (stored) {
        const kept: IPreparedValue | null = readPreparedValue(stored.bytes, address);
        if (kept) {
          const decoded: unknown = AutoMovieCompiler.decode(kept.payload);
          if (validKnown(decoded, identity))
            return { ...decoded, inputs: [...decoded.inputs] };
          write(`The stored compiler digest for ${identity} is damaged and is computed again.`);
        } else write(`The stored compiler digest for ${identity} is damaged and is computed again.`);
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

  /** Read and verify the stored executable bundle of `known`, or null when it is absent or damaged. */
  async function readStoredBundle(
    identity: string,
    compilerDigest: string,
  ): Promise<{
    readonly bytes: Uint8Array;
    readonly generation: string | undefined;
  } | null> {
    const { bundle: address } = addresses(identity);
    try {
      const stored: IAutoMovieCompilerStorage.IStored | null = await storage.read(address);
      if (stored === null) return null;
      const kept: IPreparedValue | null = readPreparedValue(stored.bytes, address);
      if (
        kept === null ||
        AutoMovieGeometryPicture.digestAutoMovieBytes(kept.payload) !== compilerDigest
      ) {
        write(`The stored compiler bundle for ${identity} is damaged and is computed again.`);
        return { bytes: new Uint8Array(0), generation: stored.generation };
      }
      return { bytes: kept.payload, generation: stored.generation };
    } catch (error) {
      write(`The stored compiler bundle could not be read: ${String(error)}`);
      return null;
    }
  }

  /** Store the verified executable bundle under its identity and option address. */
  async function storeBundle(
    identity: string,
    bundleBytes: Uint8Array,
    expected: string | null,
  ): Promise<void> {
    if ((await sdkIdentity()) !== identity) return;
    const { bundle: address } = addresses(identity);
    try {
      await storage.store({
        address,
        expected,
        bytes: writePreparedValue({ address, lines: [], payload: bundleBytes }),
      });
    } catch (error) {
      write(`The compiler bundle could not be stored: ${String(error)}`);
    }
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
      if (bytes !== null && loaded?.compilerDigest === known!.compilerDigest)
        await storeBundle(known!.identity, bytes, null);
      if (
        loaded === undefined || loaded.compilerDigest !== known!.compilerDigest
      ) {
        if (bytes === null) {
          const { identity, compilerDigest }: IKnownCompiler = known!;
          const stored = await readStoredBundle(identity, compilerDigest);
          if (stored !== null && stored.bytes.length > 0) {
            bytes = stored.bytes;
          } else {
            const expected: string | null = stored?.generation ?? null;
            known = await bundle(identity);
            if (known.compilerDigest === compilerDigest)
              await storeBundle(identity, bytes!, expected);
          }
        } else {
          const { identity }: IKnownCompiler = known!;
          await storeBundle(identity, bytes, null);
        }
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

function validKnown(value: unknown, identity: string): value is IKnownCompiler {
  if (value === null || typeof value !== "object") return false;
  const known = value as Partial<IKnownCompiler>;
  return (
    known.identity === identity &&
    typeof known.compilerDigest === "string" &&
    AutoMovieGeometrySha256DigestPattern.test(known.compilerDigest) &&
    Array.isArray(known.inputs) &&
    known.inputs.length > 0 &&
    known.inputs.every((input: unknown): boolean => typeof input === "string" && path.isAbsolute(input))
  );
}

function programOf({ compilerDigest }: IKnownCompiler): string {
  return JSON.stringify([
    compilerDigest,
    process.version,
    process.platform,
    process.arch,
  ]);
}

/** The bundling options that decide the executable bytes. */
const BUNDLE_OPTIONS: string = "node-cjs-es2022-metafile-v2";
