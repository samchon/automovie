import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

const GUARDED = [
  "@automovie/render",
  "@automovie/exchange",
  "@automovie/compiler",
  "@automovie/geometry",
  "../doctor/runDoctorCommand",
  "../render/runRenderCommand",
] as const;

function guardHeavy(): void {
  for (const id of GUARDED)
    vi.doMock(id, () => {
      throw new Error(`eager load of ${id}`);
    });
}

function capture(stream: NodeJS.WriteStream): string[] {
  const writes: string[] = [];
  vi.spyOn(stream, "write").mockImplementation(((
    chunk: string | Uint8Array,
  ): boolean => {
    writes.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString());
    return true;
  }) as never);
  return writes;
}

describe("Host command dispatch module loads", () => {
  afterEach(() => {
    vi.resetModules();
    for (const id of GUARDED) vi.doUnmock(id);
    vi.restoreAllMocks();
  });

  test("help prints command records without loading implementations or optional peers", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { run } = await import("../../commandLine/run");
    assert.equal(await run(["node", "automovie", "--help"], process.cwd(), "bin"), 0);
    const text: string = stdout.join("");
    assert.match(text, /Production commands:/u);
    assert.match(text, /doctor/u);
    assert.match(text, /render/u);
    assert.match(text, /cache/u);
  });

  test("a failed command dispatch leaves help and later dispatch usable", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { run } = await import("../../commandLine/run");
    await assert.rejects(
      run(["node", "automovie", "unknown-command"], process.cwd(), "bin"),
      { message: 'Unknown command "unknown-command". See automovie --help.' },
    );
    assert.equal(await run(["node", "automovie", "--help"], process.cwd(), "bin"), 0);
    assert.match(stdout.join(""), /Production commands:/u);
  });

  test("a render-using graph loads through the same boundary detector", async () => {
    vi.resetModules();
    guardHeavy();
    await assert.rejects(async () => {
      await import("@automovie/render");
    }, (error: unknown) => {
      const message = error instanceof Error
        ? `${error.message} ${(error as { cause?: Error }).cause?.message ?? ""}`
        : String(error);
      assert.match(message, /eager load of @automovie\/render/u);
      return true;
    });
  });
});
