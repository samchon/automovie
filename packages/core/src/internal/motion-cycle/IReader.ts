/** The parts that differ between the kinds of cycle. */
export interface IReader {
  turns: (t: number) => number;
  period: (t: number) => number;
  when: (turns: number) => number;
}
