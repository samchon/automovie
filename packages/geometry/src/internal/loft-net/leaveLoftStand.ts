import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import { liftLoftCrossing } from "./liftLoftCrossing";
import type { prepareLoftSlide } from "./prepareLoftSlide";
import { walkOnStand } from "./walkOnStand";

/**
 * Find where a line along the skin of a part comes out of another part.
 *
 * From within the other part it goes on to the next way out, and from outside back to the
 * last one. So it finds one place on each line, however far the skins have moved and however
 * flatly they meet. Skins that face each other are joined as far as the gap between them is
 * filled, and the line comes out only there, as far from the one as from the other.
 *
 * @param from Place on the line, a length along it and a share round the part to add.
 * @param cell A cell of the other part near the place.
 * @param near Distance at which the skins meet.
 * @param beside Where the lines on both sides of this one come out. A rim goes on without a jump, so the search starts between them, and from the place alone where that finds nothing.
 * @returns The place with the closest place on both parts, or null where the line does not come out.
 */
export function leaveLoftStand({ beside, ...line }: ILine & {
  readonly beside?: readonly [ILoftPlace, ILoftPlace] | undefined;
}): ILook | null {
  if (beside) {
    const { slide, from } = line;
    const [[one], [two]] = beside.map((place) => slide.between(from.along, from.turn, place)) as [readonly [number, number], readonly [number, number]];
    const met: ILook | null = search({ ...line, from: { ...from, length: (one + two) / 2 } });
    if (met) return met;
  }
  return search(line);
}

function search({ slide, own, other, from: { along, turn, length, share }, cell, coming: { ahead, side }, near, holds }: ILine): ILook | null {
  const [back, forth] = slide.range(along);
  let known: number = cell;
  const walk = (at: Vector): ILoftPlace => {
    const place: ILoftPlace = walkOnStand(other, known, ...at);
    known = place.cell;
    return place;
  };
  const look = (way: number): ILook => {
    const foot: ILoftPlace = slide.slide(along, turn, way, share);
    let place: ILoftPlace = walk(foot.at);
    const bare: ILook = {
      at: foot.at,
      length: way,
      out: side * place.distance,
      advance: Math.abs(place.distance),
      places: [foot, place],
    };
    if (side < 0 || inner(foot.normal, place.normal) >= 0)
      return bare;
    // Facing skins meet above both feet. Just inside the other skin the bare
    // distance alone is already small, even when the crossing is still far
    // along the line. Keep the lift on both sides of that zero. It may
    // disappear around a bend, so it cannot lengthen a step from inside.
    if (bare.out <= 0)
      return {
        ...bare,
        out: bare.out - liftLoftCrossing([own, other], bare.places, () => true, holds),
      };
    // Go up from the skin to where the other one is as far.
    let [at, height]: [Vector, number] = [foot.at, 0];
    let facing = true;
    for (let step: number = 0; step < BETWEEN; ++step) {
      const cosine: number = inner(foot.normal, place.normal);
      if (cosine >= 0) {
        facing = false;
        break;
      }
      const more: number = (place.distance - height) / (1 - cosine);
      if (Math.abs(more) <= near / 4) break;
      if (height + more < 0) {
        facing = false;
        break;
      }
      height += more;
      at =
        [foot.at[0] + height * foot.normal[0], foot.at[1] + height * foot.normal[1], foot.at[2] + height * foot.normal[2]];
      place = walk(at);
    }
    const lift = liftLoftCrossing([own, other], [foot, place], () => true, holds);
    const out = height - lift;
    const across = place.distance - lift;
    return {
      at,
      length: way,
      // A small last increment can still leave one skin outside the bracket's precision.
      out: Math.abs(out) >= Math.abs(across) ? out : across,
      // Keep the step from the first skin even when the other residual is larger.
      advance: facing ? Math.abs(out) : bare.advance,
      places: [foot, place],
    };
  };
  let now: ILook = look(Math.min(forth, Math.max(back, length)));
  const within: boolean = now.out < 0;
  const way: number = within ? ahead : -ahead;
  let last: ILook = now;
  for (let step: number = 0; now.out < 0 === within; ++step) {
    if (Math.abs(now.out) <= near) return now;
    // No skin is closer than the distance to it.
    const next: number = Math.min(
      forth,
      Math.max(
        back,
        now.length + way * Math.max(LEAST * other.part.solid.detail, now.advance),
      ),
    );
    if (step === STEPS || next === now.length) return null;
    last = now;
    now = look(next);
  }
  // Over the last step the way out is nearly straight, so the chord of its ends lands beside the place. Where
  // that leaves more than half of the step, as before a jump to another sheet, the next look halves it.
  let halve: boolean = false;
  for (let halving: number = 0; halving < HALVINGS && Math.abs(now.out) > near;) {
    const gap: number = now.length - last.length;
    const share: number = halve ? 0.5 : Math.min(1 - RIM, Math.max(RIM, last.out / (last.out - now.out)));
    const middle: ILook = look(last.length + share * gap);
    if (Math.abs(middle.out) <= near) return middle;
    if ((middle.out < 0) === (now.out < 0)) now = middle;
    else last = middle;
    halve = !halve && Math.abs(now.length - last.length) > Math.abs(gap) / 2;
    if (!halve) ++halving;
  }
  // A change of the nearest sheet can jump over zero. Keep only a
  // point on this bracket that actually meets the requested precision.
  return Math.abs(now.out) <= near ? now : null;
}

type Vector = readonly [number, number, number];

/** Least step, in the cells of the other part. ESTIMATE: skins that meet flatly come closer by little, and a step over less than a cell passes no form of theirs. */
const LEAST: number = 0.5;
/** Most steps along the line, and most halvings of the last one. ESTIMATES: a line of a hundred cells, and a millionth of a cell. */
const STEPS: number = 200;

const HALVINGS: number = 20;

/** Share of the last step that a chord keeps from both of its ends. ESTIMATE: each look then cuts off something on the longer side. */
const RIM: number = 0.05;

/** Most steps to the place between two skins. Each leaves what they bend on the way, which is little over a few cells. */
const BETWEEN: number = 4;

/** A line along a part, and the other part that it comes out of. */
interface ILine {
  readonly holds?: readonly [number, number] | undefined;
  readonly slide: ReturnType<typeof prepareLoftSlide>;
  readonly own: ILoftStand;
  readonly other: ILoftStand;
  readonly from: { readonly along: number; readonly turn: number; readonly length: number; readonly share: number };
  readonly cell: number;
  readonly coming: Pick<ILoftSkinNet.IComing, "ahead" | "side">;
  readonly near: number;
}

/** Where a line stands at a length, and how far that is out of the other part. */
interface ILook {
  readonly at: Vector;
  readonly length: number;
  readonly out: number;
  /** Length to advance before applying the minimum step. */
  readonly advance: number;
  readonly places: readonly [own: ILoftPlace, other: ILoftPlace];
}

const inner = ([a, b, c]: Vector, [x, y, z]: Vector): number => a * x +
  b * y +
  c * z;
