/** Detached visual fields used to identify a repaint independently of physical material. */
export interface IVisualFinish {
  readonly color: string;
  readonly metallic: number | null;
  readonly roughness: number | null;
}
