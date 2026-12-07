import { AutoMovieEngineBroadPhase } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IHumanAuditPartnerCandidate } from "./IHumanAuditPartnerCandidate";
import type { IHumanAuditPartnerReader } from "./IHumanAuditPartnerReader";
import type { IHumanAuditPartners } from "./IHumanAuditPartners";
import { accumulateHumanAuditTravel } from "./accumulateHumanAuditTravel";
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
 * another; each segment's travel is kept at every sample.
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
    (person: IAutoMovieMotionHumanAuditPartner.IPerson): IHumanAuditPartnerReader => {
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
  const sweep: ReturnType<typeof AutoMovieEngineBroadPhase.prepareSweep> =
    AutoMovieEngineBroadPhase.prepareSweep(people.length);
  const bounds: Float64Array = new Float64Array(people.length * 6);
  const now: IEnteringFrame[] = new Array<IEnteringFrame>(people.length);
  const kept: Uint8Array = new Uint8Array(people.length);
  for (let k: number = 0; k < times.length; ++k) {
    for (let p: number = 0; p < people.length; ++p) {
      const reader: IHumanAuditPartnerReader = readers[p]!;
      const frame: IEnteringFrame = reader.frame(
        reader.place(reader.bones(times[k]!)),
      );
      // The travel reader's step from the previous placement, as it sums it.
      reader.travelled[k] =
        k === 0
          ? reader.travel([frame.placed])[0]!
          : accumulateHumanAuditTravel(
              reader.travelled[k - 1]!,
              reader.travel([now[p]!.placed, frame.placed])[1]!,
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
