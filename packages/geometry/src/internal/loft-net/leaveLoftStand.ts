import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import type { prepareLoftSlide } from "./prepareLoftSlide";
import { walkOnStand } from "./walkOnStand";

/** Least step, in the cells of the other part. ESTIMATE: skins that meet flatly come closer by little, and a step over less than a cell passes no form of theirs. */
const LEAST: number = 0.5;

/** Most steps along the line, and most halvings of the last one. ESTIMATES: a line of a hundred cells, and a millionth of a cell. */
const STEPS: number = 200;
const HALVINGS: number = 20;

/**
 * Find where a line along the skin of a part comes out of another part.
 *
 * From within the other part it goes on to the next way out, and from outside back to the
 * last one. So it finds one place on each line, however far the skins have moved and however
 * flatly they meet.
 *
 * @param from Place on the line, a length along it and a share round the part to add.
 * @param ahead 1 where the part comes out along its sketches, and -1 against them.
 * @param side 1 where the part shows outside of the other, and -1 within it.
 * @param near Distance at which the skins meet.
 * @returns The place, or null where the line does not come out.
 */
export function leaveLoftStand({ slide, from: { along, turn, length, share }, other, cell, ahead, side, near }: {
  readonly slide: ReturnType<typeof prepareLoftSlide>;
  readonly from: { readonly along: number; readonly turn: number; readonly length: number; readonly share: number };
  readonly other: ILoftStand;
  /** A cell of the other part near the place. */
  readonly cell: number;
  readonly ahead: 1 | -1;
  readonly side: 1 | -1;
  readonly near: number;
}): { readonly own: ILoftPlace; readonly other: ILoftPlace } | null {
  const [back, forth] = slide.range(along);
  let known: number = cell;
  const look = (at: number): { readonly at: number; readonly out: number; readonly own: ILoftPlace; readonly other: ILoftPlace } => {
    const own: ILoftPlace = slide.slide(along, turn, at, share);
    const place: ILoftPlace = walkOnStand(other, known, ...own.at);
    known = place.cell;
    return { at, out: side * place.distance, own, other: place };
  };
  let now = look(Math.min(forth, Math.max(back, length)));
  const within: boolean = now.out < 0;
  const way: number = within ? ahead : -ahead;
  let last = now;
  for (let step: number = 0; now.out < 0 === within; ++step) {
    if (Math.abs(now.out) <= near) return now;
    // No skin is closer than the distance to it.
    const next: number = Math.min(forth, Math.max(back, now.at + way * Math.max(LEAST * other.part.solid.detail, Math.abs(now.out))));
    if (step === STEPS || next === now.at) return null;
    last = now;
    now = look(next);
  }
  for (let halving: number = 0; halving < HALVINGS && Math.abs(now.out) > near; ++halving) {
    const middle = look((last.at + now.at) / 2);
    if (middle.out < 0 === now.out < 0) now = middle;
    else last = middle;
  }
  return now;
}
