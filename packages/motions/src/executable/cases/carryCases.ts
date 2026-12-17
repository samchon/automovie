import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { carryActionCases } from "./carryActionCases";

/*
 * Capture cases of a rigid box and a level tray carried in both hands, for each
 * body: the sweep's, or `m-average` when absent.
 */
export function* carryCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  // One body's performances are released before the next body is built.
  for (const id of bodies)
    yield* carryActionCases(
      FamilyCaseKit.body(id),
      bodies.length === 1 ? "" : `-${id}`,
    );
}
