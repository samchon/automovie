/** Only a bounded trial can interrupt a dispatch. Ordinary provider errors keep their own path. */
export class TrialExhausted extends Error {
  public constructor(reason: string, stage: string) {
    super(`The compiler trial stopped at ${reason}. Unresolved work includes ${stage}.`);
    this.name = "TrialExhausted";
  }
}
