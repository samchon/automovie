import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { validateInitialPropMounts } from "../rider-placement/validateInitialPropMounts";
import type { IInitialHumanPropCustody } from "./IInitialHumanPropCustody";
import type { IHeld } from "./prepare-initial-prop-holds/IHeld";
import { prepareInitialPropHolds } from "./prepareInitialPropHolds";

/** Admit initial hand authority before any prop reader binds its declaration. */
export function prepareInitialHumanPropCustody(
  input: Pick<IAutoMovieMotionHumanPerformance.IInput, "props" | "performers">,
): IInitialHumanPropCustody {
  const diagnostics: IAutoMovieMotionError[] = [];
  const sink: Pick<IHumanPerformanceState, "diagnostics"> = { diagnostics };
  const declared: Map<string, IAutoMovieMotionHumanProp> = new Map();
  // The last declaration of a prop owns its first declaration's position.
  for (const prop of input.props ?? []) declared.set(prop.subject, prop);
  const props: readonly IAutoMovieMotionHumanProp[] = validateInitialPropMounts(
    [...declared.values()],
    (error: AutoMovieMotionHumanRefusal): void => recordHumanRefusal(sink, error),
  );
  const holds: Map<string, readonly IHeld[]> = new Map();
  if (!props.some(({ held }: IAutoMovieMotionHumanProp): boolean => held !== undefined))
    return { props, holds, diagnostics };
  const people: ReadonlyMap<string, IAutoMovieMotionHumanPerformer> = new Map(
    input.performers.map(
      (performer: IAutoMovieMotionHumanPerformer): [string, IAutoMovieMotionHumanPerformer] =>
        [performer.subject, performer],
    ),
  );
  const byHolder: Map<string, IAutoMovieMotionHumanProp[]> = new Map();
  for (const prop of props) {
    if (prop.held === undefined) continue;
    const subject: string = prop.held.subject;
    if (!people.has(subject))
      throw new AutoMovieMotionHumanRefusal({
        structural: true,
        kind: "participant",
        axis: `props.${prop.subject}.held.subject`,
        value: subject,
        feasible: { kind: "alternatives", values: [...people.keys()] },
        reason: `no performer named ${subject} holds ${prop.subject}`,
        fix: "name a performer of this performance as the prop's holder",
      });
    const own: IAutoMovieMotionHumanProp[] | undefined = byHolder.get(subject);
    if (own === undefined) byHolder.set(subject, [prop]);
    else own.push(prop);
  }
  const admitted: Set<string> = new Set();
  for (const [subject, own] of byHolder) {
    const performer: IAutoMovieMotionHumanPerformer = people.get(subject)!;
    const fitted: readonly IHeld[] = prepareInitialPropHolds(
      performer.body,
      subject,
      own,
      (error: AutoMovieMotionHumanRefusal): void => recordHumanRefusal(
        sink,
        error.locate({ performer: subject, act: "initial", instance: 0 }),
        0,
        performer.at,
      ),
    );
    holds.set(subject, fitted);
    for (const { prop } of fitted) admitted.add(prop);
  }
  return {
    props: props.map((prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp => {
      const { held, ...placed } = prop;
      return held === undefined || admitted.has(prop.subject) ? prop : placed;
    }),
    holds,
    diagnostics,
  };
}
