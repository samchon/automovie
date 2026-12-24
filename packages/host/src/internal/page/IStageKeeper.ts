/**
 * Run a stage, or give back what it answered to the same input before.
 *
 * The input and the answer are plain data, and the input holds everything beside
 * the stage's own program that decides the answer.
 */
export interface IStageKeeper {
  <I, O>(stage: string, run: (input: I) => O, input: I): O;
}
