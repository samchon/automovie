/** What the shot does not tell of a body in a contact, so the body is not heard. */
export interface IContactGap {
  /** What is missing: how it sounds, or the size of one that rings by its size. */
  readonly missing: "material" | "size";

  /** The participant that lacks it. */
  readonly subject: string;
}
