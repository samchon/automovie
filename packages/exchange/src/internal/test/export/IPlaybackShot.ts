/** Independent view of the portable scene, editorial span and camera. */
export interface IPlaybackShot {
  /** Relative location of the imported document. */
  readonly asset: string;
  /** Active camera node pointer. */
  readonly camera: string;
  /** Inclusive and exclusive production frame boundaries. */
  readonly start: number;
  /** First excluded production frame. */
  readonly end: number;
  /** Display index within the trimmed export. */
  readonly offset: number;
  /** Original untrimmed opening supplied by the source editor. */
  readonly outputStartSeconds?: number;
  /** Source seconds at the original occurrence opening. */
  readonly sourceStartSeconds: number;
  /** Source seconds per display second. */
  readonly rate: number;
  /** Local output seconds of the first displayed frame. */
  readonly begin: number;
  /** Local output seconds of the last displayed frame. */
  readonly last: number;
}
