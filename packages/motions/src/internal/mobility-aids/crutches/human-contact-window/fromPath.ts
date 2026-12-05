import type { IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";

import type { IPath as IHumanContactWindowPath } from "./IPath";
import type { IContacts as IHumanContactWindowContacts } from "./IContacts";
import { RATE as HUMAN_CONTACT_WINDOW_RATE } from "./RATE";
import { BEARING as HUMAN_CONTACT_WINDOW_BEARING } from "./BEARING";
import type { Toes as HumanContactWindowToes } from "./Toes";
import type { ITimed as IHumanContactWindowTimed } from "./ITimed";
import { timed as humanContactWindowTimed } from "./timed";
import { contacts as humanContactWindowContacts } from "./contacts";
import { locks as humanContactWindowLocks } from "./locks";

/**
 * A plan's foot windows timed by its planned toe path.
 *
 * A port of orangeduck/Motion-Matching, `resources/generate_database.py` at
 * 346e8baa90e724b26c65ebfdf49729ebecb06b15 (MIT, "Copyright (c) 2021 Daniel
 * Holden"), lines 135-176: the toe's velocity by central difference at
 * `RATE`, `0.5 * (p[t+1] - p[t]) * 60 + 0.5 * (p[t] - p[t-1]) * 60`, the
 * first and last samples extrapolated as `v[0] = v[1] - (v[3] - v[2])` and
 * `v[-1] = v[-2] + (v[-2] - v[-3])`; a foot in contact where the toe's speed
 * is below `THRESHOLD`; then each foot's samples cleaned by a median filter
 * of `FILTER` samples in `nearest` mode, "a kind of majority vote" that
 * removes short runs. scipy's median filter takes the sample at rank `size //
 * 2` of the window from `size // 2` before the sample to `(size - 1) // 2`
 * after it, the ends repeating their edge sample, so a sample is in contact
 * where at least `FILTER - FILTER // 2` of its window are. The source reads
 * its toe joints only, with no height test; the toe here is each foot's
 * `Toes` bone origin, the metatarsophalangeal joint, read in the frame of the
 * support it bears on (contacts.md, "Measure slip ... in its frame"), which
 * on a static support is the world's.
 *
 * The law keeps its intent: which foot bears on which support, and how
 * (`kind`, `support`, `region`, `load`), as its declared windows state it. A
 * contact run of a foot becomes one window carrying the first declared
 * bearing window of that foot it overlaps, timed by the run; a run that
 * overlaps none, a foot the law holds in the air, bears on nothing. Every
 * other window is kept as declared.
 *
 * Each foot's contact is then locked as the same source's controller locks it
 * (`controller.cpp` `contact_update` with `spring.h`'s
 * `inertialize_transition`, `inertialize_update` and
 * `decay_spring_damper_implicit`, `common.h`'s `fast_negexpf`), run over the
 * toe's samples at the step `1 / RATE`: a contact that begins locks the toe
 * where it is shown, a contact that ends or an animated toe farther than
 * `UNLOCK` from the lock lets it go, and each change blends out by a
 * critically damped offset of half-life `HALFLIFE`. The source projects the
 * locked point onto its ground at the foot's height (`contact_point.y =
 * foot_height`); the lock is projected onto the plan's floor beneath it
 * (`IPath.floor`) the same way, and keeps the shown toe's height where the
 * plan gives no floor. The lock's offset from the animated toe at each sample
 * is what `locked` lays on the plan's leg goals, read linearly between
 * samples. Where the plan gives a floor, the shown contact is also held at
 * least at it, as the source clamps its IK target above its ground.
 *
 * @param props The declared windows, the plan's length and its toe path.
 * @returns The windows, the feet's timed by their path, and the locks'
 *   offsets.
 * @throws When the plan is shorter than the four samples the source's end
 *   extrapolation reads.
 */
export function fromPath(props: IHumanContactWindowPath): IHumanContactWindowContacts {
  const count: number = Math.floor(props.end * HUMAN_CONTACT_WINDOW_RATE) + 1;
  if (count < 4)
    throw new Error(
      `A plan of ${props.end} s holds fewer than the four samples a toe's velocity is extrapolated from`,
    );
  // Each sample's second.
  const times: readonly number[] = Array.from(
    { length: count },
    (_: unknown, sample: number): number =>
      Math.min(props.end, sample / HUMAN_CONTACT_WINDOW_RATE),
  );
  // The windows sorted once as they enter: each foot's bearing ones in
  // order, and every other, kept as declared.
  const kept: IAutoMovieMotionHumanContactWindow[] = [];
  const left: IAutoMovieMotionHumanContactWindow[] = [];
  const right: IAutoMovieMotionHumanContactWindow[] = [];
  for (const w of props.windows)
    (!HUMAN_CONTACT_WINDOW_BEARING.includes(w.kind)
      ? kept
      : w.part === "leftFoot"
        ? left
        : w.part === "rightFoot"
          ? right
          : kept
    ).push(w);
  // Both toes at every sample, read once.
  const sampled: readonly HumanContactWindowToes[] = times.map((t: number): HumanContactWindowToes =>
    props.toes(t),
  );
  const leftToes: IAutoMovieVector3[] = sampled.map(
    (toes: HumanContactWindowToes): IAutoMovieVector3 => toes.leftFoot,
  );
  const rightToes: IAutoMovieVector3[] = sampled.map(
    (toes: HumanContactWindowToes): IAutoMovieVector3 => toes.rightFoot,
  );
  const leftTimed: IHumanContactWindowTimed = humanContactWindowTimed(props.end, times, left, humanContactWindowContacts(leftToes));
  const rightTimed: IHumanContactWindowTimed = humanContactWindowTimed(
    props.end,
    times,
    right,
    humanContactWindowContacts(rightToes),
  );
  return {
    windows: [...kept, ...leftTimed.windows, ...rightTimed.windows],
    offsets: {
      leftFoot: humanContactWindowLocks(
        leftToes,
        leftTimed.labels,
        props.floor === undefined
          ? undefined
          : (toe: IAutoMovieVector3): number => props.floor!("leftFoot", toe),
      ),
      rightFoot: humanContactWindowLocks(
        rightToes,
        rightTimed.labels,
        props.floor === undefined
          ? undefined
          : (toe: IAutoMovieVector3): number =>
              props.floor!("rightFoot", toe),
      ),
    },
  };
}
