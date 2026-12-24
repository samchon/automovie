import type { IScenePart } from "./structures/IScenePart";

/**
 * Lay the parts of a scene on its clock.
 *
 * A part stands in its first moment before it begins and in its last one after it has ended.
 * Among the parts of one player the first one is seen from the begin of the scene, and each one
 * until the next begins.
 *
 * @param secondsOf How long the staging of a part is, 0 for one that cannot be drawn.
 */
export function layParts(
  parts: readonly IScenePart[],
  secondsOf: (part: IScenePart) => number,
): layParts.IScene {
  const laid: layParts.IPart[] = [];
  /** The last part of each player so far. */
  const lasts = new Map<string, number>();
  for (const part of parts) {
    const player: string = part.player ?? part.id;
    const last: number | undefined = lasts.get(player);
    const from: number = part.from ?? (last === undefined ? 0 : laid[last]!.to);
    if (last !== undefined) laid[last] = { ...laid[last]!, seen: { ...laid[last]!.seen, to: from } };
    lasts.set(player, laid.length);
    laid.push({ part, player, from, to: from + secondsOf(part), seen: { from: last === undefined ? 0 : from, to: null } });
  }
  return { parts: laid, seconds: Math.max(0, ...laid.map(({ to }) => to)) };
}
export namespace layParts {
  /** All parts on one clock. */
  export interface IScene {
    /** In the order of the scene. */
    readonly parts: readonly IPart[];

    /** When the last one ends. */
    readonly seconds: number;
  }

  /** One part with its seconds of the scene. */
  export interface IPart {
    readonly part: IScenePart;
    readonly player: string;
    readonly from: number;
    readonly to: number;

    /** When it is drawn. `null`, to the end of the scene. */
    readonly seen: { readonly from: number; readonly to: number | null };
  }

  /** The second of the staging of a part that is drawn at a second of the scene, or `null` while it is not drawn. */
  export function secondOf({ from, to, seen }: IPart, second: number): number | null {
    if (second < seen.from || (seen.to !== null && second >= seen.to)) return null;
    return Math.min(Math.max(second, from), to) - from;
  }
}
