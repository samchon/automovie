import type { IMotionSession } from "./IMotionSession";

/** The compiler of the present SDK, which is bundled and loaded only for what needs it. */
export interface IMotionCompiler {
  /** Identity of the compiler, the runtime and the machine, and the files that the compiler is made of. */
  readonly identify: () => Promise<{ readonly program: string; readonly inputs: readonly string[] }>;

  /** Load what the last `identify` named. Its program differs when the files changed meanwhile. */
  readonly load: () => Promise<{ readonly program: string; readonly open: (
    entry: string,
  ) => IMotionSession
  }>;

  /** Close the sessions. */
  readonly close: () => void;
}
