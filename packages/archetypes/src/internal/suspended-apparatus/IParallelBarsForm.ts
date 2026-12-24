/** What two level bars side by side are built as. */
export interface IParallelBarsForm {
  /** What the apparatus is called. */
  readonly name: string;

  /** Whether the rails are oval, with a height of their own, or round. */
  readonly oval: boolean;

  /** Whether each girder has feet outward, or crossbars tie the two girders. */
  readonly feet: boolean;

  /** How a struck rail sounds. */
  readonly acoustic: "metal" | "wood";
}
