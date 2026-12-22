/**
 * Work a worker has begun, written before the work starts so that it names what
 * was running when the worker stops answering or dies. A later step replaces it.
 */
export interface ICaseStep {
  /** The test file, relative to its package. */
  file: string;

  /** The running test, absent while the file loads or its suites' hooks run. */
  id?: string;

  /** The running test's full name. */
  test?: string;

  /** The time the work may take, in milliseconds. */
  limitMs: number;

  /** The begin on `process.hrtime`'s clock, which all processes share. */
  startedMs: number;

  /** The worker's process. */
  pid: number;
}
