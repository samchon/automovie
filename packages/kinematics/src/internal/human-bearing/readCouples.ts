import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { sameStructure } from "../human-goals/sameStructure";
import { motionFailure } from "../motion/motionFailure";
import type { ICouple } from "./ICouple";

type Props = Extract<IHumanAction.Part, { type: "bearPerson" }>["props"];
interface IRole {
  readonly row: Reader.IAction;
  readonly props: Props;
  readonly clock: Pick<ICouple, "from" | "start" | "end" | "to">;
}

/**
 * Match the roles of every borne body.
 *
 * All roles tell the same coupling on the same clock, and one of them alone
 * plays nothing. Only a bearer whose borne body is no performer of the scene
 * stands by itself, with its hands where they wait. Everyone who names a
 * coupling that cannot be read is refused together.
 */
export function readCouples(
  context: Pick<IGoalContext, "actors">,
  actions: readonly IHumanAction[],
): readCouples.IReading {
  const roles: IRole[] = [];
  const refused = new Map<Reader.IAction, IAutoMovieCompilerFinding[]>();
  /** The roles that cannot be read, with the partners that they name. */
  const faults: { readonly partners: Props["partners"]; readonly errors: readonly IAutoMovieCompilerFinding[] }[] = [];
  function refuse(rows: readonly Reader.IAction[], errors: readonly IAutoMovieCompilerFinding[]): void {
    for (const row of new Set(rows)) refused.set(row, [...refused.get(row) ?? [], ...errors]);
  }
  const failure = (row: Reader.IAction, kind: "timing" | "conflict" | "reference", reason: string) =>
    motionFailure("motion.bearPerson", kind, row.action, "matching participants with one ordered bearing interval", reason,
      [row.performer, row.action]).errors;
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type !== "bearPerson") continue;
    const { props } = part;
    const seconds = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const start: number | undefined = seconds.get(props.start), end: number | undefined = seconds.get(props.end);
    const from: number | undefined = props.reach === undefined ? start : seconds.get(props.reach);
    const to: number | undefined = props.back === undefined ? end : seconds.get(props.back);
    const errors: readonly IAutoMovieCompilerFinding[] | null =
      start === undefined || end === undefined || from === undefined || to === undefined
        ? failure(row, "timing", "The coupling names an instant that its act does not have.")
      : from > start || start >= end || end > to
        ? failure(row, "timing", `The body rests ${end - start} seconds, reached in ${start - from} and set down in ${to - end}.`)
      : props.partners[props.role] !== row.performer
        ? failure(row, "reference", "The performer does not play the role that it is given.") : null;
    if (errors) {
      faults.push({ partners: props.partners, errors });
      refuse([row], errors);
    } else roles.push({ row, props, clock: { from: from!, start: start!, end: end!, to: to! } });
  }
  const couples: ICouple[] = [];
  const taken = new Set<IRole>();
  for (const role of roles) {
    if (taken.has(role)) continue;
    const { row, props, clock } = role;
    const { partners, key, secondKey } = props;
    const team: IRole[] = roles.filter((other) => sameStructure(other.props.partners, partners) &&
      other.clock.from < clock.to && clock.from < other.clock.to);
    for (const other of team) taken.add(other);
    const rows: readonly Reader.IAction[] = team.map((other) => other.row);
    // A partner that cannot be read is why the team is short, not a fault of the others.
    const partner = faults.find((fault) => sameStructure(fault.partners, partners));
    if (partner) {
      refuse(rows, partner.errors);
      continue;
    }
    if (new Set(team.map((other) => other.props.role)).size !== team.length || team.some((other) =>
      !sameStructure({ ...other.props, role: props.role }, props) || !sameStructure(other.clock, clock))) {
      refuse(rows, failure(row, "conflict", "The bodies do not name the same hold on the same clock."));
      continue;
    }
    const staged: boolean = context.actors.has(partners.borne);
    const errors: IAutoMovieCompilerFinding[] = [];
    const bearers: ICouple.IBearer[] = [];
    for (const name of ["bearer", "second"] as const) {
      const performer: string | undefined = partners[name];
      const own: Props["key"] | undefined = name === "bearer" ? key : secondKey;
      if (performer === undefined && own === undefined) continue;
      const played: IRole | undefined = team.find((other) => other.props.role === name);
      if (performer === undefined || own === undefined || !played)
        errors.push(...failure(row, "reference", `The ${name} has no key, no performer or no action of the coupling.`));
      else bearers.push({ role: name, performer, row: played.row, key: own });
    }
    const borne: IRole | undefined = team.find((other) => other.props.role === "borne");
    if (staged && !borne) errors.push(...failure(row, "reference", "The borne body plays no action of the coupling."));
    if (new Set([partners.borne, ...bearers.map(({ performer }) => performer)]).size !== bearers.length + 1)
      errors.push(...failure(row, "reference", "A body cannot bear itself."));
    if (errors.length) refuse(rows, errors);
    else couples.push({ borne: partners.borne, row: borne?.row ?? null, bearers, extra: props.extra ?? 0,
      down: props.down ?? { type: "stand" }, ...clock });
  }
  return { couples, refused };
}

/** Companion types of {@link readCouples}. */
export namespace readCouples {
  export interface IReading {
    readonly couples: readonly ICouple[];
    /** The actions of every coupling that cannot be read, and why. */
    readonly refused: ReadonlyMap<Reader.IAction, readonly IAutoMovieCompilerFinding[]>;
  }
}
