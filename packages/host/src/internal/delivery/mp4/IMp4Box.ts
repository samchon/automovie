/**
 * One box's type and payload range in its buffer.
 */
export interface IMp4Box {
  /**
   * The four-character box type.
   */
  type: string;

  /**
   * First payload byte, after the header.
   */
  start: number;

  /**
   * One past the last payload byte.
   */
  end: number;

  /** Already decoded children when several fields use the same container. */
  children?: readonly IMp4Box[];
}
