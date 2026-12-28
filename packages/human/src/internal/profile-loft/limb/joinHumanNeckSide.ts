/**
 * The outline of the side between the neck and the ear, seen from in front: the neck up to where the skin leaves it, and the jaw and the
 * skull above, which meet in one round.
 *
 * The jaw and the skull are one line that leans outwards from the angle of the jaw to the tragion and rounds in under the angle until it
 * stands inside the neck. The skin is the broader of both, and where they cross a parabola that touches both stands for the corner. A line
 * that arrived level at the angle would stand out there as a ring round the neck, over a hollow under the ear.
 *
 * Where the neck is broader than the jaw the neck goes on over the angle, and runs out into the skull up to the tragion.
 *
 * @param neck Half breadth of the neck by its height.
 * @param at The three heights between which the outline passes from the neck to the skull, in millimetres.
 * @param jaw Half breadth between the angles of the jaw.
 * @param ear Half breadth at the tragion, and how much it widens there over one millimetre of height.
 * @param round Half the height over which the corner between the neck and the jaw is rounded, in millimetres.
 * @returns Half breadth by the height, up to the tragion.
 */
export function joinHumanNeckSide(
  neck: (height: number) => number,
  at: { readonly leave: number; readonly angle: number; readonly ear: number },
  jaw: number, ear: { readonly half: number; readonly slope: number }, round: number,
): (height: number) => number {
  const rise: number = at.ear - at.angle;
  const span: number = at.angle - at.leave;
  if (rise <= 0 || span <= 0) return (height) => height >= at.angle ? Math.max(jaw, neck(at.angle)) : neck(height);
  // The branch of the jaw runs straight up to the ear, so the line leaves the angle along its chord and bends only to meet the skull.
  // A jaw as broad as the skull starts upright.
  const slope: number = Math.max(0, (ear.half - jaw) / rise);
  // Under the angle the line rounds in by as much as it needs to have passed the round before the skin leaves the neck.
  const half: number = Math.min(round, span / 2);
  const lean: number = Math.max(slope, (jaw - neck(at.leave)) / (span - half));
  const bend: number = (lean - slope) / span;
  const under = (height: number): number => {
    const down: number = at.angle - height;
    return jaw - down * (slope + bend * down);
  };
  // The round begins and ends where the neck stands this far inside and outside of the jaw.
  const width: number = half * lean;
  const broader = (over: number): number => {
    if (over >= width) return over;
    if (over <= -width) return 0;
    return (over + width) * (over + width) / (4 * width);
  };
  const here: number = neck(at.angle);
  const step: number = STEP * span;
  const run: number = (here - neck(at.angle - step)) / step;
  // Over the angle the skin goes on with the breadth and the lean it has there, of the jaw, of a broader neck or of the round between.
  const start: number = jaw + broader(here - jaw);
  const part: number = here - jaw >= width ? 1 : Math.max(0, (here - jaw + width) / (2 * width));
  const lead: number = (1 - part) * slope + part * run;
  return (height) => {
    if (height <= at.leave) return neck(height);
    if (height <= at.angle) {
      const line: number = under(height);
      return line + broader(neck(height) - line);
    }
    const t: number = (height - at.angle) / rise;
    const s: number = 1 - t;
    return s * s * (s * start + t * (3 * start + rise * lead))
      + t * t * (t * ear.half + s * (3 * ear.half - rise * ear.slope));
  };
}

/** Share of the way under the angle of the jaw over which the slope of the neck is read there. */
const STEP: number = 1e-5;
