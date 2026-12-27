/** What a glTF file holds of one animated property. */
export interface IDeliveryStreams {
  /** Numbers in one source key, or null where the source decides. */
  readonly components: number | null;
  /** A cubic curve may not fall below zero. Which values a key may have is tested where it is read. */
  readonly positive: boolean;
  /** Written properties. Several entries receive one number each of the same key. */
  readonly streams: readonly [string, ...string[]];
}
