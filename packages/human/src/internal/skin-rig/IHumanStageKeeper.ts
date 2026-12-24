/**
 * Run a stage of the preparation, or give back what it answered to the same input
 * before.
 *
 * The input and the answer are plain data, and the input holds everything beside
 * the stage's own code that decides the answer.
 */
export interface IHumanStageKeeper {
  <I, O>(stage: string, run: (input: I) => O, input: I): O;
}
