/** What is known of an object that stands within a named value. */
export interface IKnownPart {
  /** The digest that names it, or null where it is not large. */
  readonly digest: string | null;
  /** The bytes by which it is written where it is not large. */
  readonly bytes?: Uint8Array | undefined;
}
