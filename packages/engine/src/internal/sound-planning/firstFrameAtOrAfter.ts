/**
 * The first frame whose second `frame / fps` is at or after `seconds`.
 *
 * The comparison is the one a drawn frame's second makes, so a span bounded by
 * these frames holds exactly the frames the picture shows inside it. A second
 * before zero gives frame zero.
 */
export function firstFrameAtOrAfter(seconds: number, fps: number): number {
  let frame: number = Math.max(0, Math.ceil(seconds * fps));
  while (frame > 0 && (frame - 1) / fps >= seconds) --frame;
  while (frame / fps < seconds) ++frame;
  return frame;
}
