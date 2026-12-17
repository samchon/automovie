import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";

/** Capture-local skin and iris paint on one private render template. */
export interface IHumanSkinPainter {
  /**
   * Show one resolved appearance, or the prepared one for undefined.
   * Apply before another layer, such as brow paint, borrows the colour
   * buffers. Roughness alone may change while such a layer is active.
   *
   * @throws Error while another layer holds a buffer this change replaces.
   */
  apply(paint: IHumanSkinPaint | undefined): void;

  /**
   * Restore the template's buffers, colours and roughness. Dispose layers in
   * reverse order of creation. Repeat calls do nothing.
   */
  dispose(): void;
}
