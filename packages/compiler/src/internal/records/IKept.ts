/** What is known of a value that was answered and is therefore never changed. */
export interface IKept {
  /** Session-local monotonic handle id for O(1) identity tracking. */
  readonly id: number;

  /** Digest that stands for it in another value, made when it is first asked for. Null: it is written in full. */
  readonly digest: string | null;

  /** Cached `content:<sha256>` version string for O(1) repeat keying of both small and large kept values. */
  readonly version: string;

  /** The value itself and every buffer behind it, with their bytes. */
  readonly owners: ReadonlyMap<object, number>;
}
