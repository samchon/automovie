import type { IHumanBrowPaint } from "../../../internal/brow-appearance/IHumanBrowPaint";

/** Capture-local skin paint with one retained binding per side. */
export interface IHumanBrowPainter {
  /** Replace the complete pair. Omitted sides return to the original skin. */
  apply(paints: readonly IHumanBrowPaint[]): void;

  /** Restore the original colour buffers before retiring the private template. */
  dispose(): void;
}
