import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { prepareRootTracks } from "./prepareRootTracks";
import type { IRetainedProps } from "./retainedProps";
import { rigSite } from "./retainedRigs";

/** A performer without goals of its own is where its motion states. */
const stated: ApplyGoals = (_, owner) => ({ success: true, value: owner });

/** Prepare the samples of the performers over their own motion and over any goals laid on it. */
export function prepareActorReads(
  { performers, plans, rigs, groups }: Pick<IKinematicBinding, "performers" | "plans" | "rigs" | "groups">,
): prepareActorReads.IReads {
  const byId = new Map(performers.map(({ id }, index) => [id, index]));
  const plan = (index: number, instant: Reader.IInstant, fits: prepareActorReads.Fits | undefined, form: "full" | "subject") => {
    const { id, sample } = plans[index]!;
    return sample(instant, groups?.offsets.get(id), fits?.get(id) ?? stated, form);
  };
  const sample: prepareActorReads.IReads["sample"] = (id, instant, fits) => {
    const index = byId.get(id);
    return index === undefined ? undefined : plan(index, instant, fits, "subject");
  };
  const base: prepareActorReads.IReads["base"] = (id, instant, fits) => {
    const found = sample(id, instant, fits);
    return found?.errors?.length ? undefined : found?.subject;
  };
  return { byId, plan, sample, base, carrier: (fits) => (id, site, instant, selected) => {
    if (!byId.has(id)) return undefined;
    const subject = selected?.bones ? selected : base(id, instant, fits);
    if (!subject) return undefined;
    if (site === undefined) return selected?.root ?? subject.root;
    const rig = rigs.get(id);
    const local = rig && subject.bones && rigSite(rig, subject.bones, site, subject.motion?.pose.compression);
    if (local) return Rigid.prepareCompose(selected?.root ?? subject.root)(local);
    if (rig?.human) return undefined;
    const frame = subject.frames.find((item) => item.type === "site" && item.path.length === 1 && item.path[0] === site);
    return frame && { position: frame.world.translation, rotation: frame.world.rotation };
  } };
}

/** Companion types of {@link prepareActorReads}. */
export namespace prepareActorReads {
  export type Fits = ReadonlyMap<string, ApplyGoals>;

  export type Sample = ReturnType<ReturnType<typeof prepareRootTracks>["sample"]>;

  export interface IReads {
    /** The place of each performer in the declared order. */
    readonly byId: ReadonlyMap<string, number>;
    /** A performer by its place, with its solids where the form is full. */
    plan(index: number, instant: Reader.IInstant, fits: Fits | undefined, form: "full" | "subject"): Sample;
    /** A performer by its name, with what is wrong at that instant. */
    sample(id: string, instant: Reader.IInstant, fits?: Fits): Sample | undefined;
    /** A performer at an instant at which nothing is wrong with it. */
    base(id: string, instant: Reader.IInstant, fits?: Fits): Reader.ISubject | undefined;
    /** The frames that the performers carry. */
    carrier(fits?: Fits): NonNullable<IRetainedProps["carrier"]>;
  }
}
