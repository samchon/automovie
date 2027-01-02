import { AutoMovieCompiler, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import fs, { type FileHandle } from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import { createCompilerStorage } from "./createCompilerStorage";
import { withArchiveTicket } from "./withArchiveTicket";

const address: string = AutoMovieCompiler.jobAddress("job", "input", "sdk");
const bytes: Uint8Array = Uint8Array.of(1, 2, 3, 4);

async function withObject(
  run: (storage: IAutoMovieCompilerStorage, file: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-job-"));
  try {
    const storage = createCompilerStorage(root);
    assert.equal(await storage.read(address), null);
    assert.ok(await storage.store({ address, expected: null, bytes }));
    const folder: string = readProductionLayout(root).cache("compiler");
    await run(storage, path.join(folder, (await fs.readdir(folder))[0]!));
  } finally {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
    await fs.rm(root, { recursive: true, force: true });
  }
}

/** Observe the object alone, excluding lock files and the archive trimmer. */
function observe(file: string, afterRead?: (position: number) => void) {
  const reads: number[] = [];
  const handles: FileHandle[] = [];
  const open = fs.open;
  const whole = vi.spyOn(fs, "readFile");
  vi.spyOn(fs, "open").mockImplementation(async (...args): Promise<FileHandle> => {
    const handle: FileHandle = await open(...args);
    if (args[0] !== file) return handle;
    handles.push(handle);
    const read = handle.read.bind(handle);
    vi.spyOn(handle, "read").mockImplementation((async (
      buffer: Uint8Array, offset: number, length: number, position: number,
    ) => {
      const result = await read(buffer, offset, length, position);
      reads.push(result.bytesRead);
      afterRead?.(position);
      return result;
    }) as typeof handle.read);
    return handle;
  });
  syncBuiltinESMExports();
  return (): number[] => {
    assert.ok(handles.every((handle) => handle.fd === -1));
    assert.equal(whole.mock.calls.filter(([name]) => name === file).length, 0);
    return reads;
  };
}

test.each(["forced", "oversized", "exact", "refused"])(
  "%s job reads only the generation and required payload",
  async (kind): Promise<void> => {
    await withObject(async (storage, file): Promise<void> => {
      using compiler = new AutoMovieCompiler();
      const reads = observe(file);
      let builds: number = 0;
      const verified: number[] = [];
      const result = await compiler.runJob({
        name: "job", identity: "input", sdkIdentity: "sdk", storage,
        maximumBytes: kind === "oversized" ? 3 : 4,
        replace: kind === "forced",
        run: async () => {
          ++builds;
          return { identity: "input", bytes: Uint8Array.of(5) };
        },
        verify(candidate) {
          verified.push(candidate[0]!);
          return kind === "refused" && candidate[0] === 1 ? "damaged" : null;
        },
      });
      assert.ok(result.success);
      assert.deepEqual(reads(), kind === "exact" ? [16, 4] :
        kind === "refused" ? [16, 4, 16] : [16, 16]);
      assert.equal(builds, kind === "exact" ? 0 : 1);
      assert.deepEqual(verified, kind === "exact" ? [1] : kind === "refused" ? [1, 5] : [5]);
      assert.deepEqual(result.value.bytes, kind === "exact" ? bytes : Uint8Array.of(5));
      assert.equal(result.warnings?.length ?? 0, kind === "oversized" || kind === "refused" ? 1 : 0);
    });
  },
);

test.each(["same", "replaced", "denied"])("Windows renewal fallback under a ticket for %s generation", async (kind) => {
  await withObject(async (storage, file) => {
    const initial = await storage.read(address);
    assert.ok(initial);
    const denied = Object.assign(new Error("unexpected status failure"), { code: "EIO" });
    const open = fs.open;
    const lstat = fs.lstat;
    const renew = vi.spyOn(fs, "utimes");
    let attempts = 0;
    vi.spyOn(fs, "open").mockImplementation(async (...args) => {
      const handle = await open(...args);
      if (args[0] === file)
        vi.spyOn(handle, "utimes").mockImplementation(async () => {
          ++attempts;
          assert.equal(existsSync(file + ".lock"), true);
          if (kind === "replaced") {
            renameSync(file, file + ".old");
            writeFileSync(file, Buffer.alloc(20, 5));
          }
          throw Object.assign(new Error("read-only handle"), { code: "EPERM" });
        });
      return handle;
    });
    vi.spyOn(fs, "lstat").mockImplementation((async (...args: Parameters<typeof lstat>) => {
      if (kind === "denied" && attempts && args[0] === file) throw denied;
      return lstat(...args);
    }) as typeof lstat);
    syncBuiltinESMExports();
    if (kind === "denied") await assert.rejects(storage.read(address), (error) => error === denied);
    else assert.deepEqual(await storage.read(address), initial);
    assert.equal(attempts, 1);
    assert.equal(renew.mock.calls.filter(([target]) => target === file).length, kind === "same" ? 1 : 0);
    assert.equal(existsSync(file + ".lock"), false);
    if (kind === "replaced") assert.deepEqual(readFileSync(file), Buffer.alloc(20, 5));
  });
});

test("ticket cleanup preserves an undefined rejection before a failed unlock", async () => {
  await withObject(async (_storage, file) => {
    const lock = file + ".lock";
    const folder = path.dirname(file);
    const failure = new Error("unlock refused");
    const operation = vi.fn<() => Promise<void>>().mockRejectedValue(undefined);
    const remove = vi.spyOn(fs, "rmdir").mockRejectedValueOnce(failure);
    syncBuiltinESMExports();
    await assert.rejects(withArchiveTicket(file, false, operation), (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.ok(Object.hasOwn(error, "cause"));
      assert.equal(error.cause, undefined);
      assert.deepEqual(error.errors, [undefined, failure]);
      return true;
    });
    assert.equal(operation.mock.calls.length, 1);
    assert.deepEqual(remove.mock.calls, [[lock]]);
    assert.deepEqual(await fs.readdir(lock), []);
    assert.deepEqual((await fs.readdir(folder)).filter((name) => name.startsWith(".archive-")), []);
    remove.mockRestore();
    syncBuiltinESMExports();
    await fs.rmdir(lock);
    assert.equal(await withArchiveTicket(file, false, async () => 7), 7);
    assert.equal(existsSync(lock), false);
  });
});

test("a replacement between header and payload cannot mix generations", async () => {
  await withObject(async (storage, file) => {
    const original = await storage.read(address);
    assert.ok(original);
    let replaced: boolean = false;
    const reads = observe(file, (position): void => {
      if (position !== 0 || replaced) return;
      replaced = true;
      renameSync(file, file + ".prior");
      writeFileSync(file, Buffer.alloc(18, 7));
    });
    assert.deepEqual(await storage.read(address), original);
    assert.deepEqual(reads(), [16, 4]);
    assert.equal(await storage.store({ address, expected: original.generation, bytes }), false);
    assert.deepEqual((await storage.read(address))?.bytes, Uint8Array.of(7, 7));
  });
});

test("only a matched generation invokes current under the ticket, before install and trim", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "guarded-store-"));
  const trimmed: number[] = [];
  const controller = new AbortController();
  const storage = createCompilerStorage(root, {
    stored: async (size) => { trimmed.push(size); },
    close: async () => {},
  }, controller.signal);
  try {
    assert.equal(await storage.store({ address, expected: null, bytes }), true);
    const original = await storage.read(address);
    assert.ok(original);
    const folder = readProductionLayout(root).cache("compiler");
    const [name] = await fs.readdir(folder);
    const file = path.join(folder, name!);
    const before = await fs.readFile(file);
    const reason = new Error("guard interrupted");
    let calls = 0;
    for (const action of ["conflict", "veto", "throw", "abort"]) {
      const request: IAutoMovieCompilerStorage.IWrite = {
        address, expected: action === "conflict" ? null : original.generation,
        bytes: Uint8Array.of(9),
        current() {
          ++calls;
          assert.equal(this, request);
          assert.equal(existsSync(file + ".lock"), true);
          assert.deepEqual(readFileSync(file), before);
          if (action === "throw") throw reason;
          if (action === "abort") controller.abort(reason);
          return action !== "veto";
        },
      };
      const previous = calls;
      if (action === "throw" || action === "abort")
        await assert.rejects(storage.store(request), (error) => error === reason);
      else assert.equal(await storage.store(request), false);
      assert.equal(calls - previous, action === "conflict" ? 0 : 1);
      assert.deepEqual(await fs.readFile(file), before);
      assert.deepEqual(await fs.readdir(folder), [name]);
      assert.deepEqual(trimmed, [16 + bytes.length]);
    }
    const retry = createCompilerStorage(root);
    assert.equal(await retry.store({
      address, expected: original.generation, bytes: Uint8Array.of(8),
      current() { return true; },
    }), true);
    const saved = await retry.read(address);
    assert.ok(saved);
    assert.notEqual(saved.generation, original.generation);
    assert.deepEqual(saved.bytes, Uint8Array.of(8));
    // An old adapter can discard the optional guard. A successful write alone
    // cannot establish that the adapter honored it.
    const legacy: IAutoMovieCompilerStorage = {
      read: retry.read,
      store: ({ address, expected, bytes }) => retry.store({ address, expected, bytes }),
    };
    let consulted = false;
    assert.ok(await legacy.store({
      address, expected: saved.generation, bytes,
      current() { consulted = true; return false; },
    }));
    assert.equal(consulted, false);
    assert.deepEqual((await retry.read(address))?.bytes, bytes);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("a torn generation can be replaced and failed publication keeps the last bytes", async () => {
  await withObject(async (storage, file) => {
    await fs.truncate(file, 5);
    const torn = await storage.read(address);
    assert.ok(torn);
    assert.equal(torn.generation.length, 10);
    assert.equal(torn.size, 0);
    assert.ok(await storage.store({ address, expected: torn.generation, bytes }));
    const valid = await storage.read(address);
    assert.ok(valid);
    const rename = fs.rename;
    vi.spyOn(fs, "rename").mockImplementation(async (source, target) => {
      if (target === file) throw new Error("cannot publish");
      await rename(source, target);
    });
    syncBuiltinESMExports();
    await assert.rejects(storage.store({
      address, expected: valid.generation, bytes: Uint8Array.of(6),
    }), /cannot publish/u);
    assert.deepEqual(await storage.read(address), valid);
  });
});

test("publication reads the standing generation once, after the new bytes are staged", async () => {
  await withObject(async (storage, file) => {
    const { generation } = (await storage.read(address))!;
    const order: string[] = [];
    let retire: boolean = false;
    const writeFile = fs.writeFile;
    vi.spyOn(fs, "writeFile").mockImplementation(async (...args: Parameters<typeof writeFile>) => {
      await writeFile(...args);
      if (path.basename(String(args[0])) !== "object") return;
      order.push("staged");
      // As a trim does, between the start of a publication and its end.
      if (retire) await fs.rm(file);
    });
    const open = fs.open;
    vi.spyOn(fs, "open").mockImplementation(async (...args: Parameters<typeof open>) => {
      if (args[0] === file) order.push("read");
      return open(...args);
    });
    syncBuiltinESMExports();

    assert.ok(await storage.store({ address, expected: generation, bytes }));
    assert.deepEqual(order, ["staged", "read"]);

    const published = (await storage.read(address))!;
    retire = true;
    assert.equal(await storage.store({ address, expected: published.generation, bytes }), false);
    assert.equal(await storage.read(address), null);
  });
});

test("recovers a dead publication reservation and keeps the last generation", async () => {
  await withObject(async (storage, file) => {
    const current = (await storage.read(address))!;
    const reservation: string = file + ".lock";
    mkdirSync(reservation);
    writeFileSync(path.join(reservation, "owner-2147483647-.render-dead00"), "");
    assert.equal(
      await storage.store({ address, expected: current.generation, bytes: Uint8Array.of(9) }),
      true,
    );
    assert.deepEqual((await storage.read(address))?.bytes, Uint8Array.of(9));
  });
});

test("aborting during the payload read closes the object without returning bytes", async () => {
  await withObject(async (storage, file) => {
    const abort = new AbortController();
    const reads = observe(file, (position): void => {
      if (position === 16) abort.abort();
    });
    await assert.rejects(storage.readBounded!(address, { signal: abort.signal }), {
      name: "AbortError",
    });
    assert.deepEqual(reads(), [16, 4]);
    assert.deepEqual((await storage.read(address))?.bytes, bytes);
  });
});
