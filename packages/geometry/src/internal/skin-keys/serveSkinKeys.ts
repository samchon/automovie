import type { ISkinKeyScope } from "./ISkinKeyScope";
import type { ISkinKeySolver } from "./ISkinKeySolver";
import type { ISkinKeyWorkerInput } from "./ISkinKeyWorkerInput";
import type { ISkinKeyWorkerOutput } from "./ISkinKeyWorkerOutput";
import type { ISkinSurface } from "./ISkinSurface";
import { listMovedBuffers } from "./listMovedBuffers";
import { prepareSkinKeySolver } from "./prepareSkinKeySolver";

/** Solve the skin keys that the page of a thread asks for. */
export function serveSkinKeys(scope: ISkinKeyScope): void {
  const solvers: Map<number, () => ISkinKeySolver> = new Map();
  scope.listen((message: unknown): void => {
    const input: ISkinKeyWorkerInput = message as ISkinKeyWorkerInput;
    if (input.type === "open") {
      try {
        const solver: ISkinKeySolver = prepareSkinKeySolver(input.source);
        solvers.set(input.skin, (): ISkinKeySolver => solver);
      } catch (error) {
        // Each key of the skin answers with the reason.
        solvers.set(input.skin, (): never => {
          throw error;
        });
      }
      return;
    }
    if (input.type === "close") {
      solvers.delete(input.skin);
      return;
    }
    try {
      const solver: ISkinKeySolver = solvers.get(input.skin)!();
      if (input.type === "solve") {
        const surface: ISkinSurface = solver.solve(input.request);
        answer({ type: "surface", surface }, Object.values(surface));
      } else {
        const shading: Int16Array = solver.shade(input.request, input.offsets);
        answer({ type: "shading", shading }, [shading]);
      }
    } catch (error) {
      answer(
        { type: "failure", message: error instanceof Error ? error.message : String(error) },
        [],
      );
    }
  });

  function answer(
    output: ISkinKeyWorkerOutput,
    values: readonly unknown[],
  ): void {
    scope.post(
      output,
      listMovedBuffers(
        values.filter((value): value is ArrayBufferView =>
          ArrayBuffer.isView(value),
        ),
      ),
    );
  }
}
