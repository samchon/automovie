import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import { limbFindings } from "../human-action/limbFindings";
import type { IWearTie } from "../human-dressing/IWearTie";
import { prepareAdditions } from "../human-layers/prepareAdditions";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { groupBodies } from "./groupBodies";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyMover } from "./IBodyMover";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodySolution } from "./IBodySolution";
import type { IBodySupports } from "./IBodySupports";
import { prepareBodyFit } from "./prepareBodyFit";

const NONE: IBodySupports = { terms: [], pins: [], unbalanced: [], loads: [] };

/**
 * Prepare the final pose of every performer whose limbs answer to a goal or who
 * wears a layer.
 *
 * The goals first state where they put each limb. The whole body then takes the
 * least change that keeps every limit, together with the bodies that it holds on
 * to or that hold on to it. What even that misses is found where the pose is
 * read.
 *
 * @param props.performers Those whose own motion states limb goals.
 * @param props.layers What each performer's layers add to the body, by performer.
 * @param props.supports What the laws say about each performer's bearings, by performer.
 * @param props.ties What ties two parts together, of one performer or of two.
 * @param props.read A performer's reference at an instant, null where it has none.
 * @param props.solve Gives the solution of the bodies that change together, by the
 *   search or from what is known already. The search is called without it.
 * @returns The final poses. `turned` tells how a hold that may give was turned
 *   from its own frame, null for one that no body was asked for. `refusals` name
 *   the limits that no change of the bodies keeps, with the bodies of each.
 */
export function prepareBodyFits(props: {
  readonly fits: ReadonlyMap<string, ApplyGoals>;
  readonly performers: readonly string[];
  readonly layers: ReadonlyMap<string, Pick<prepareAdditions.IProps, "layers" | "led">>;
  readonly supports: ReadonlyMap<string, IBodySupports>;
  readonly ties: readonly IWearTie[];
  readonly rigs: Rigs;
  readonly actions: readonly Reader.IAction[];
  readonly contacts: readonly Reader.IContact[];
  readonly interval: IAutoMovieMotionInterval;
  material(id: string): IBodyMaterial | null;
  read(id: string, instant: Reader.IInstant): Reader.ISubject | null;
  solve?(performers: readonly string[], search: () => IBodySolution | null): IBodySolution | null;
}): {
  readonly fits: ReadonlyMap<string, ApplyGoals>;
  readonly refusals: readonly { readonly performers: readonly string[]; readonly refusal: IBodyRefusal }[];
  turned(freedom: IBodyFreedom): Frame | null;
} {
  const { fits, layers, rigs, actions, interval, material, ties } = props;
  const members = new Map<string, ReturnType<typeof bind>>();
  function bind(id: string) {
    const fit: ApplyGoals | undefined = fits.get(id);
    const contacts: Reader.IContact[] = props.contacts.filter(({ performer }) => performer === id);
    const supports: IBodySupports = props.supports.get(id) ?? NONE;
    const read = (instant: Reader.IInstant): Reader.ISubject | null => props.read(id, instant);
    const events: number[] = [
      ...fit?.times ?? [], ...contacts.flatMap(({ start, end }) => [start, end]),
      ...actions.flatMap((row) => row.performer === id ? [row.interval.start, row.interval.end] : []),
      ...[...supports.pins, ...supports.unbalanced, ...supports.loads,
        ...ties.filter(({ from, to }) => from.performer === id || to.performer === id)].flatMap(({ start, end }) => [start, end]),
    ];
    const worn = layers.get(id);
    const added: prepareAdditions.IOutput | null = worn ? prepareAdditions({ ...worn, events, contacts, read }) : null;
    return { id, fit, contacts, supports, events, added, read, material: () => material(id),
      loose: (...[limb, instant]: Parameters<IBodyMember["loose"]>) => fit?.loose?.(limb, instant) ?? false,
      terms: (...[limb, instant]: Parameters<IBodyMember["terms"]>) => fit?.terms?.(limb, instant) ?? null };
  }
  for (const id of new Set([...props.performers, ...layers.keys(), ...fits.keys(), ...props.supports.keys()])) members.set(id, bind(id));

  const movers = new Map<string, IBodyMover>();
  const refused: { readonly performers: readonly string[]; readonly refusal: IBodyRefusal }[] = [];
  const turns: ReturnType<typeof prepareBodyFit>["turned"][] = [];
  for (const ids of groupBodies([...members.values()], interval, ties)) {
    const joined = ids.flatMap((id) => {
      const rig = rigs.get(id);
      if (!rig?.human || !rig.skeleton || !rig.resolve) return [];
      const member = members.get(id) ?? bind(id);
      members.set(id, member);
      return [{ ...member, rig }];
    });
    const names: readonly string[] = joined.map(({ id }) => id);
    const solved = prepareBodyFit({ members: joined, interval, events: joined.flatMap(({ events }) => events),
      ties: ties.filter(({ from }) => ids.includes(from.performer)),
      solve: (search) => props.solve ? props.solve(names, search) : search() });
    turns.push(solved.turned);
    refused.push(...solved.refusals.map((refusal) => ({ performers: names, refusal })));
    for (const [i, mover] of solved.movers.entries()) if (mover) movers.set(joined[i]!.id, mover);
  }

  const result = new Map(fits);
  for (const [id, { fit, added }] of members) {
    const move: IBodyMover | undefined = movers.get(id);
    if (!move && !fit && !added) continue;
    const own: readonly IBodyRefusal[] = refused.flatMap(({ performers, refusal }) => performers.includes(id) ? [refusal] : []);
    /** Why a limit is missed at a time, null where the solve kept them all. */
    const refusalAt = (time: number): IBodyRefusal | null => own.find(({ witness: { interval: span } }) =>
      span && span.start <= time && time <= span.end) ?? null;
    const apply = (instant: Reader.IInstant, owner: Reader.ISubject):
      IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject> => {
      const stated = fit?.(instant, owner);
      if (stated && !stated.success) return stated;
      const reference: Reader.ISubject = stated?.value ?? owner;
      const { subject, missed } = move?.(reference, instant) ?? { subject: reference, missed: [] };
      const errors: IAutoMovieCompilerFinding[] = [
        ...subject.limbs.flatMap(limbFindings),
        ...missed.flatMap(({ bone, metres, degrees }) => motionFailure("motion.body", "reach", metres * 1000,
          "at most one millimetre and half a degree off its place",
          `The held part misses its place by ${metres * 1000} mm and ${degrees} degrees.`, [id, bone]).errors),
        ...fit?.check?.(instant, subject) ?? [],
      ];
      return errors.length ? { success: false, value: subject, errors: errors.map((error) =>
        ({ ...error, ...refusalAt(instant.filmSecond) ?? {}, location: { subject: id, filmTime: instant.filmSecond } })) }
        : { success: true, value: subject };
    };
    // Rates of the goals alone no longer bound a pose that the body moves.
    const times: readonly number[] | undefined = added ? [...fit?.times ?? [], ...added.times] : fit?.times;
    result.set(id, Object.assign(apply, { times, loose: fit?.loose, terms: fit?.terms, check: fit?.check },
      move ? {} : fit ? { windows: fit.windows, spans: fit.spans } : { windows: [], spans: [] }));
  }
  return { fits: result, refusals: refused, turned(freedom): Frame | null {
    for (const read of turns) {
      const found: Frame | null = read(freedom);
      if (found) return found;
    }
    return null;
  } };
}
