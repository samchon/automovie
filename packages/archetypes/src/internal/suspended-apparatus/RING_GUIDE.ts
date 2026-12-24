/**
 * The amateur boxing body's ring, metres: the `size` of the square inside the
 * ropes, the canvas's height or `platform`, the `apron` beyond the ropes, how far
 * the posts stand inside the edge, the ropes' thickness without the cover and
 * their heights above the canvas.
 *
 * @reference AIBA, Manufacturer Guidelines: AIBA Official Ring, 12 February 2014,
 *   pp. 4 to 9,
 *   https://www.iba.sport/wp-content/uploads/2019/02/AIBA_RING_MANUFACTURER_GUIDE_12.02.2014.pdf:
 *   canvas, apron, skirts, poles and ropes.
 */
export const RING_GUIDE: Readonly<
  Record<"size" | "platform" | "apron" | "postInset" | "rope", number> & {
    levels: readonly number[];
  }
> = {
  size: 6.1,
  platform: 1,
  apron: 0.85,
  postInset: 0.35,
  rope: 0.04,
  levels: [0.4, 0.7, 1, 1.3],
};
