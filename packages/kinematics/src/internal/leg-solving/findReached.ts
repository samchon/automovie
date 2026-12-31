import { boxesOfBodies } from "../edge-passing/boxesOfBodies";
import { joinBoxes } from "../edge-passing/joinBoxes";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { boxesOfMatter } from "../loose-running/boxesOfMatter";
import { groupLoose } from "../loose-running/groupLoose";
import { freeSpans } from "../root-carrying/freeSpans";
import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { IReachedBody } from "./IReachedBody";
import type { ITimed } from "./ITimed";
import { holdFindings } from "./holdFindings";
import { orderRequests } from "./orderRequests";

/**
 * Tell whether a finished movement has brought something to a loose thing that ran without it.
 *
 * What can meet a loose thing is asked of the stated ways and of estimated reaches, before any step is solved.
 * A solve can lead a root away from its way, and a load or a cut can draw matter out farther than its reach. Then
 * something may stand where the run knew of nothing. Boxes around the finished movement tell both. They are laid
 * beside the earlier ones and never replace them, so another round can only join more. There are only so many ways to
 * join a number of things, so the rounds end.
 *
 * Where it gives `null`, the boxes around the places of things that ran apart never met. So these things did not touch.
 *
 * @param props.timed The staging before its loose things had a place in the order.
 * @param props.requests What ran together in the movement.
 * @param props.laid The pieces by which that was grouped.
 * @param props.finished The movement that came out.
 * @returns `null` when every run knew what came near it.
 */
export function findReached(props: {
  readonly timed: ITimed;
  readonly requests: readonly ILooseRequest[];
  readonly laid: IMovement["pieces"];
  readonly finished: Pick<IMovement, "pieces" | "runs">;
  readonly state: IPassState;
}): IReached | null {
  const { requests, laid, finished, state } = props;
  // What the grouping tells has been told where its runs were ordered.
  const { timed } = holdFindings(props.timed);
  const { bodies } = timed.staging;
  if (
    requests.length === 0 &&
    bodies.every(({ rig }) => (rig.rig.loose ?? []).length === 0) &&
    freeSpans(timed).length === 0
  )
    return null;
  const boxOf: ReturnType<typeof boxesOfBodies> = boxesOfBodies(timed, finished.pieces);
  const owns: readonly IReachedBody["own"][] = bodies.map((_, body) => boxOf(body));
  const matter: readonly IReachedBody["matter"][] = boxesOfMatter(timed, finished, (body) => owns[body]!);
  const next: IPassState = {
    ...state,
    reached: owns.map((own, body): IReachedBody => {
      const before: IReachedBody | undefined = state.reached?.[body];
      return {
        own: joinBoxes(own, before?.own),
        matter: new Map([
          ...(before?.matter ?? []),
          ...Array.from(matter[body]!, ([part, boxes]) =>
            [part, joinBoxes(boxes, before?.matter.get(part))] as const),
        ]),
      };
    }),
  };
  const grouped: readonly ILooseRequest[] = groupLoose(timed, { pieces: laid }, undefined, next.reached).value;
  if (areSame(requests, grouped)) return null;
  const known: ReadonlyMap<string, ReadonlySet<number>> = new Map(
    requests.flatMap(({ members, leaders }) => {
      const led: ReadonlySet<number> = new Set([...leaders, ...members.map(({ part: { body } }) => body)]);
      return members.map((member) => [nameOf(member), led] as const);
    }),
  );
  return {
    state: next,
    isOrdered: orderRequests(timed, { pieces: laid }, next).success,
    missed: grouped.flatMap(({ members, leaders }) => {
      const near: readonly number[] = [...new Set([...leaders, ...members.map(({ part: { body } }) => body)])];
      return members.flatMap((member) => {
        const beside: readonly number[] = near.filter((body) =>
          body !== member.part.body && !known.get(nameOf(member))?.has(body));
        return beside.length === 0 ? [] : [{ body: member.part.body, beside }];
      });
    }),
  };
}

/** What a run did not know of. */
interface IReached {
  /** The state with the boxes of this movement, by which the next round groups. */
  readonly state: IPassState;

  /** Whether the steps can be ordered so that the runs wait for all of it. */
  readonly isOrdered: boolean;

  /** The body of each loose thing with the bodies that came near it unknown. */
  readonly missed: readonly { readonly body: number; readonly beside: readonly number[] }[];
}

/** Whether the same things run together with the same bodies beside them. */
function areSame(one: readonly ILooseRequest[], other: readonly ILooseRequest[]): boolean {
  return one.length === other.length && one.every(({ members, leaders }, at) => {
    const next: ILooseRequest = other[at]!;
    return members.length === next.members.length &&
      members.every((member, index) => nameOf(member) === nameOf(next.members[index]!)) &&
      leaders.length === next.leaders.length &&
      leaders.every((body, index) => body === next.leaders[index]);
  });
}

function nameOf({ part: { body, loose }, from, to }: ILooseRequest.IMember): string {
  return `${body}/${loose}/${from}/${to}`;
}
