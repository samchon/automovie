/** Refuse a stage value that plain JavaScript passed through. */
export function assertStage(owner: string, stage: unknown): void {
  if (stage !== "disabled" && stage !== "evidence" && stage !== "complete")
    throw new Error(
      `Unknown stage of ${owner}: a layer is disabled, evidence, or complete.`,
    );
}
