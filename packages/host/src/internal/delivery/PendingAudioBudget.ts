import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";

/** PCM awaiting its format across simultaneous tracks of one audit. */
export class PendingAudioBudget {
  private held: number = 0;

  public constructor(private readonly limit: number = MEMORY_BUDGET_BYTES) {}

  /** Charge a chunk before retaining it. A refused chunk has no charge. */
  public reserve(bytes: number): void {
    const total: number = this.held + bytes;
    if (total > this.limit)
      throw new Error(
        `FFmpeg wrote ${total} bytes of sound without naming its sample format; at most ${this.limit} bytes are kept in memory`,
      );
    this.held = total;
  }

  /** Return this track's charge after consumption or a failed decode. */
  public release(bytes: number): void {
    this.held -= bytes;
  }
}
