import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { EnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/EnteringFrame";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareTravel } from "./auto-movie-motion-human-audit-tangle-margin/prepareTravel";
import type { IHumanAuditPartnerCandidate } from "./IHumanAuditPartnerCandidate";
import type { IHumanAuditPartners } from "./IHumanAuditPartners";
import { prepareHumanAuditPartnerSweep } from "./prepareHumanAuditPartnerSweep";

/**
 * Place every person once at each audit sample, one composed read and one
 * collider placement a person and sample, and find the pairs whose boxes of
 * bounding spheres meet there. Two boxes apart at a sample hold no two
 * overlapping bounding spheres, so no part pair of theirs reads a depth
 * there. A person's placed frame is kept only at the samples where it meets
 * another; each segment's travel is kept at every sample.
 *
 * @param motion The motion the people play in.
 * @param people The people.
 * @param times The audit samples, seconds.
 * @returns The placed people and the pairs that meet.
 */
export function placeHumanAuditPartners(
  motion: IAutoMovieMotionHumanAuditMotion,
  people: readonly IAutoMovieMotionHumanAuditPartner.IPerson[],
  times: readonly number[],
): IHumanAuditPartners {
  const readers: readonly IReader[] = people.map(
    (person: IAutoMovieMotionHumanAuditPartner.IPerson): IReader => {
      const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
        person.body.tangle;
      return {
        frame: prepareEnteringFrame(model),
        place: prepareHumanColliderPlacement(person.body),
        bones: motion.bones(person.subject),
        travel: prepareTravel(model),
        radii: model.parts.map(
          (part: IAutoMovieMotionHumanAuditTangleModel.IPart): number =>
            part.radius,
        ),
        frames: new Array<IEnteringFrame | undefined>(times.length),
        travelled: new Array<Float64Array>(times.length),
      };
    },
  );
  const found: Map<number, IHumanAuditPartnerCandidate> = new Map();
  const sweep: ReturnType<typeof prepareHumanAuditPartnerSweep> =
    prepareHumanAuditPartnerSweep(people.length);
  const bounds: Float64Array = new Float64Array(people.length * 6);
  const now: IEnteringFrame[] = new Array<IEnteringFrame>(people.length);
  const kept: Uint8Array = new Uint8Array(people.length);
  for (let k: number = 0; k < times.length; ++k) {
    for (let p: number = 0; p < people.length; ++p) {
      const reader: IReader = readers[p]!;
      const frame: IEnteringFrame = reader.frame(
        reader.place(reader.bones(times[k]!)),
      );
      // The travel reader's step from the previous placement, as it sums it.
      reader.travelled[k] =
        k === 0
          ? reader.travel([frame.placed])[0]!
          : step(
              reader.travelled[k - 1]!,
              reader.travel([now[p]!.placed, frame.placed])[1]!,
            );
      now[p] = frame;
      bound(bounds, p * 6, frame.centres, reader.radii);
    }
    kept.fill(0);
    sweep(bounds, (one: number, other: number): void => {
      const index: number = one * people.length + other;
      let pair: IHumanAuditPartnerCandidate | undefined = found.get(index);
      if (pair === undefined) {
        pair = { one, other, meets: new Uint8Array(times.length) };
        found.set(index, pair);
      }
      pair.meets[k] = 1;
      kept[one] = 1;
      kept[other] = 1;
    });
    for (let p: number = 0; p < people.length; ++p)
      if (kept[p] === 1) readers[p]!.frames[k] = now[p];
  }
  return {
    placed: people.map(
      (person: IAutoMovieMotionHumanAuditPartner.IPerson, p: number) => ({
        person,
        model: person.body.tangle,
        frames: readers[p]!.frames,
        travelled: readers[p]!.travelled,
      }),
    ),
    candidates: [...found.entries()]
      .sort(([x], [y]): number => x - y)
      .map(([, pair]): IHumanAuditPartnerCandidate => pair),
  };
}

/**
 * One person's prepared readers and what they keep.
 */
interface IReader {
  frame: EnteringFrame;
  place: ReturnType<typeof prepareHumanColliderPlacement>;
  bones: (t: number) => IAutoMovieResolvedBones;
  travel: (
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ) => Float64Array[];
  radii: readonly number[];
  frames: (IEnteringFrame | undefined)[];
  travelled: Float64Array[];
}

/**
 * Each segment's travel to a sample: its travel to the previous one plus the
 * step between them, written over the step.
 */
function step(before: Float64Array, more: Float64Array): Float64Array {
  for (let s: number = 0; s < more.length; ++s) more[s] = before[s]! + more[s]!;
  return more;
}

/**
 * Write the box holding the spheres at `at`; a body without segments gets an
 * empty box, which meets nothing.
 */
function bound(
  out: Float64Array,
  at: number,
  centres: readonly IAutoMovieVector3[],
  radii: readonly number[],
): void {
  out.fill(Infinity, at, at + 3);
  out.fill(-Infinity, at + 3, at + 6);
  for (let s: number = 0; s < centres.length; ++s) {
    const { x, y, z }: IAutoMovieVector3 = centres[s]!;
    const r: number = radii[s]!;
    out[at] = Math.min(out[at]!, x - r);
    out[at + 1] = Math.min(out[at + 1]!, y - r);
    out[at + 2] = Math.min(out[at + 2]!, z - r);
    out[at + 3] = Math.max(out[at + 3]!, x + r);
    out[at + 4] = Math.max(out[at + 4]!, y + r);
    out[at + 5] = Math.max(out[at + 5]!, z + r);
  }
}
