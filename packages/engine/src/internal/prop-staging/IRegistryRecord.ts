/** A borrowed registry record and its original authored diagnostic position. */
export interface IRegistryRecord<Value> {
  /**
   * Borrowed record from the registry bucket.
   */
  value: Value;

  /**
   * Original declaration position named by duplicate and relation findings.
   */
  index: number;
}
