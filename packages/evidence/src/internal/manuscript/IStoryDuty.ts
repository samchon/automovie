/** One checklist file a layer answers. */
export interface IStoryDuty {
  /**
   * Family that decides who answers: each section for itself (`principles`,
   * `upstream`), one document for the whole layer (`obligations`) or the work
   * contracts (`discovery`).
   */
  family: "principles" | "obligations" | "upstream" | "discovery";

  /** File name inside the family's folder. */
  file: string;

  /** Whether a production without the file owes nothing for it. */
  optional: boolean;
}
