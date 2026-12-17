import { AutoMovieCoreBroadPhase } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IHumanAuditPartnerCandidate } from "./IHumanAuditPartnerCandidate";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IHumanAuditPartnerReader } from "./IHumanAuditPartnerReader";
import type { IHumanAuditPartners } from "./IHumanAuditPartners";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareTravel } from "./auto-movie-motion-human-audit-tangle-margin/prepareTravel";
import { boundHumanAuditSpheres } from "./boundHumanAuditSpheres";

/**
 * Place every person once at each audit sample, one composed read and one
 * collider placement a person and sample, and find the pairs whose boxes of
 * bounding spheres meet there. Two boxes apart at a sample hold no two
 * overlapping bounding spheres, so no part pair of theirs reads a depth
 * there. A person's placed frame is kept only at the samples where it meets
 * another. A partner record only needs travel between retained samples.
 *
 * The boxes meet through the engine's broad phase, prepared once for the
 * people and swept at each sample: the persistent sort-and-sweep of fcl
 * `broadphase_SSaP-inl.h` (`SSaPCollisionManager::collide`) and bullet3
 * `btAxisSweep3Internal.h` (`sortMinDown`, `sortMaxUp`). Once per audit:
 * the readers and the sweep. Per sample: one composed read, one placement
 * and one box a person, and one sweep.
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
  const readers: readonly IHumanAuditPartnerReader[] = people.map(
    (
      person: IAutoMovieMotionHumanAuditPartner.IPerson,
    ): IHumanAuditPartnerReader => {
      const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
        person.body.tangle;
      return {
        frame: prepareEnteringFrame(model),
        place: prepareHumanColliderPlacement(person.body),
        bones: motion.bones(person.subject),
        radii: model.parts.map(
          (part: IAutoMovieMotionHumanAuditTangleModel.IPart): number =>
            part.radius,
        ),
        frames: new Array<IEnteringFrame | undefined>(times.length),
      };
    },
  );
  const found: Map<number, IHumanAuditPartnerCandidate> = new Map();
  const sweep: ReturnType<typeof AutoMovieCoreBroadPhase.prepareSweep> =
    AutoMovieCoreBroadPhase.prepareSweep(people.length);
  const bounds: Float64Array = new Float64Array(people.length * 6);
  const now: IEnteringFrame[] = new Array<IEnteringFrame>(people.length);
  const kept: Uint8Array = new Uint8Array(people.length);
  for (let k: number = 0; k < times.length; ++k) {
    for (let p: number = 0; p < people.length; ++p) {
      const reader: IHumanAuditPartnerReader = readers[p]!;
      const frame: IEnteringFrame = reader.frame(
        reader.place(reader.bones(times[k]!)),
      );
      now[p] = frame;
      boundHumanAuditSpheres(bounds, p * 6, frame.centres, reader.radii);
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
      (
        person: IAutoMovieMotionHumanAuditPartner.IPerson,
        p: number,
      ): IHumanAuditPartnerPlaced =>
        placed(person, readers[p]!.frames),
    ),
    candidates: [...found.entries()]
      .sort(([x], [y]): number => x - y)
      .map(([, pair]): IHumanAuditPartnerCandidate => pair),
  };
}

// A held pose, an isolated person or a single meeting needs no travel
// table. Share one on demand across all partners. Only retained positions
// can be queried, so a direct step across a gap bounds every queried
// displacement without charging for a detour outside all meetings.
function placed(
  person: IAutoMovieMotionHumanAuditPartner.IPerson,
  frames: readonly (IEnteringFrame | undefined)[],
): IHumanAuditPartnerPlaced {
  let travelled: Float64Array[] | undefined;
  return {
    person,
    model: person.body.tangle,
    frames,
    get travelled(): Float64Array[] {
      if (travelled !== undefined) return travelled;
      const indices: number[] = [];
      for (let k: number = 0; k < frames.length; ++k)
        if (frames[k] !== undefined) indices.push(k);
      const rows: Float64Array[] = prepareTravel(person.body.tangle)(
        indices.map((k: number) => frames[k]!.placed),
      );
      const table: Float64Array[] = new Array<Float64Array>(frames.length);
      for (let i: number = 0; i < indices.length; ++i)
        table[indices[i]!] = rows[i]!;
      travelled = table;
      return table;
    },
  };
}
