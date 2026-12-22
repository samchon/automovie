import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import { limbFindings } from "../human-action/limbFindings";
import type { Rigs } from "../performance/retainedRigs";
import type { IBodyMaterial } from "./IBodyMaterial";
import { prepareBodyFit } from "./prepareBodyFit";

/**
 * Prepare the final pose of every performer whose limbs answer to a goal.
 *
 * The goals first state where they put each limb. The whole body then takes the
 * least change that keeps every limit, and what even that misses is found where
 * the pose is read.
 *
 * @param props.performers Those whose own motion states limb goals.
 * @param props.read A performer's reference at an instant, null where it has none.
 */
export function prepareBodyFits(props: {
  readonly fits: ReadonlyMap<string, ApplyGoals>;
  readonly performers: readonly string[];
  readonly rigs: Rigs;
  readonly actions: readonly Reader.IAction[];
  readonly contacts: readonly Reader.IContact[];
  readonly interval: IAutoMovieMotionInterval;
  material(id: string): IBodyMaterial | null;
  read(id: string, instant: Reader.IInstant): Reader.ISubject | null;
}): ReadonlyMap<string, ApplyGoals> {
  const { fits, performers, rigs, actions, interval, material, read } = props;
  const result = new Map(fits);
  for (const id of new Set([...performers, ...fits.keys()])) {
    const rig = rigs.get(id);
    const fit: ApplyGoals | undefined = fits.get(id);
    const contacts: Reader.IContact[] = props.contacts.filter(({ performer }) => performer === id);
    const loose = (limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean => fit?.loose?.(limb, instant) ?? false;
    const events: number[] = [
      ...fit?.times ?? [], ...contacts.flatMap(({ start, end }) => [start, end]),
      ...actions.flatMap((row) => row.performer === id ? [row.interval.start, row.interval.end] : []),
    ];
    const move = rig?.human && rig.skeleton && rig.resolve ? prepareBodyFit({
      rig, contacts, interval, events, loose,
      material: () => material(id), read: (instant) => read(id, instant),
    }) : null;
    const apply = (instant: Reader.IInstant, owner: Reader.ISubject):
      IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject> => {
      const stated = fit?.(instant, owner);
      if (stated && !stated.success) return stated;
      const reference: Reader.ISubject = stated?.value ?? owner;
      const subject: Reader.ISubject = move ? move(reference, instant) : reference;
      const errors: IAutoMovieCompilerFinding[] = [
        ...subject.limbs.flatMap(limbFindings), ...fit?.check?.(instant, subject) ?? [],
      ];
      return errors.length ? { success: false, value: subject, errors: errors.map((error) =>
        ({ ...error, location: { subject: id, filmTime: instant.filmSecond } })) } : { success: true, value: subject };
    };
    // Rates of the goals alone no longer bound a pose that the body moves.
    result.set(id, Object.assign(apply, { times: fit?.times, loose: fit?.loose, check: fit?.check },
      move ? {} : fit ? { windows: fit.windows, spans: fit.spans } : { windows: [], spans: [] }));
  }
  return result;
}
