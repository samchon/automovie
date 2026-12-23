import type { ISkinKeyWorkerInput } from "./ISkinKeyWorkerInput";
import type { ISkinKeyWorkerOutput } from "./ISkinKeyWorkerOutput";

/** A thread's own end of the channel to the page that started it. */
export interface ISkinKeyScope {
  /**
   * Send an answer to the page.
   *
   * @param moved The buffers of the message that the thread gives away.
   */
  post(message: ISkinKeyWorkerOutput, moved: ArrayBuffer[]): void;

  /** Receive every message of the page. */
  listen(receive: (message: ISkinKeyWorkerInput) => void): void;
}
