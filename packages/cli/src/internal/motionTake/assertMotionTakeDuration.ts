/**
 * Refuse a Human performance whose end differs from its authored shot's
 * duration, instead of adjusting either clock.
 *
 * @param shot The anchored shot.
 * @param end The performance's end in source seconds.
 * @param shots The authored shots of the source that owns the performance.
 * @throws {Error} When the shot is not authored or its duration differs.
 */
export function assertMotionTakeDuration(
  shot: string,
  end: number,
  shots: readonly { readonly id: string; readonly duration: number }[],
): void {
  if (end !== shots.find((authored) => authored.id === shot)?.duration)
    throw new Error(
      `take-anchor: Human and editorial durations differ for ${shot}`,
    );
}
