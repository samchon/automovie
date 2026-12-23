/** Chunks one side writes and a process reads, each lent until it is taken. */
export interface IFfmpegInput extends AsyncIterable<Uint8Array> {
  /** Lend one chunk. Resolves once the reader asks for what follows it. */
  write(chunk: Uint8Array): Promise<void>;

  /** End the input after the chunks written so far. */
  end(): void;

  /** Refuse every chunk not yet taken, and the reader's next request. */
  fail(error: Error): void;
}
