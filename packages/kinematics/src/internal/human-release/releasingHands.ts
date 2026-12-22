import type { AutoMovieHumanSide, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IRelease } from "../projectile-flight/IRelease";
import type { IReleasingHands } from "./IReleasingHands";

/** Group the hands of a launch by what they hold at the release. Hands that hold nothing mime. */
export function releasingHands(
  { performer }: Pick<Reader.IAction, "performer">,
  { prop, from, sides, holding, aim }: Pick<IRelease["props"], "prop" | "from" | "sides" | "holding" | "aim">,
  time: number,
  { custody, contacts }: Pick<Reader, "custody" | "contacts">,
): IReleasingHands[] {
  /** The carried prop comes first, then what the hand only helps to hold. */
  function heldBy(side: AutoMovieHumanSide): readonly string[] {
    const socket: string = side === "left" ? "gripLeft" : "gripRight";
    return [
      ...custody.flatMap((grip) => grip.carrier === performer && grip.site === socket &&
        grip.interval.start < time && time <= grip.interval.end ? [grip.prop] : []),
      ...contacts.flatMap(({ performer: owner, part, kind, support, start, end }) => owner === performer &&
        part === `${side}Hand` && kind === "grip" && support.kind === "prop" && start < time && time <= end
        ? [support.subject] : []),
    ];
  }
  const carries = (side: AutoMovieHumanSide, id: string): boolean => custody.some((grip) => grip.prop === id &&
    grip.carrier === performer && grip.site === (side === "left" ? "gripLeft" : "gripRight") &&
    grip.interval.start < time && time <= grip.interval.end);
  function group(hands: readonly AutoMovieHumanSide[], held?: string, released: string | undefined = held): IReleasingHands[] {
    const lead: AutoMovieHumanSide | undefined = held === undefined ? hands[0]
      : hands.find((side) => carries(side, held)) ?? hands[0];
    return lead === undefined ? []
      : [{ lead, others: hands.filter((side) => side !== lead), ...(released !== undefined && { prop: released }) }];
  }
  if (prop !== undefined) {
    const held: string = from?.prop ?? prop;
    const hands: readonly AutoMovieHumanSide[] = holding ? sides.filter((side) => heldBy(side).includes(held)) : sides;
    return hands.length ? group(hands, held, prop) : group(sides);
  }
  if (!holding && aim.type !== "inherit") return group(sides);
  const byProp = new Map<string | undefined, AutoMovieHumanSide[]>();
  for (const side of sides) {
    const [held] = heldBy(side);
    const hands: AutoMovieHumanSide[] | undefined = byProp.get(held);
    if (hands) hands.push(side);
    else byProp.set(held, [side]);
  }
  return [...byProp].flatMap(([held, hands]) => group(hands, held));
}
