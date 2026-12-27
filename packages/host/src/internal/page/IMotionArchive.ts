/** What a page downloads in place of a prepared module. */
export interface IMotionArchive {
  /** A digest that changes with the bytes and names them for a page. */
  readonly key: string;

  /** Whether an earlier process had computed it. */
  readonly cache: "hit" | "miss";

  readonly bytes: Buffer;

  /** Identity with which a compiled staging is loaded. Null for an encoded value. */
  readonly identity: string | null;
}
