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

  /** The child boxes, once a reader has asked for one. */
  children?: readonly IMp4Box[];
}
