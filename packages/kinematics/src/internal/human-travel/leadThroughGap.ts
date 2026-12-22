import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBlockedRoute } from "./IBlockedRoute";
import type { IGapTurn } from "./IGapTurn";
import type { ITravelGap } from "./ITravelGap";
import type { ITravelRequest } from "./ITravelRequest";
import { crossGap } from "./crossGap";
import { findClearWay } from "./findClearWay";

/** A way with a straight passage of a gap in it. */
interface IGapWay {
  legs: readonly { to: IAutoMovieVector3; room?: (place: IAutoMovieVector3) => number }[];

  /** Why the way ends before the gap or behind it. */
  refusal?: IBlockedRoute;

  /** The heading that the gap asks of the trunk, and where the body has it. */
  heading: number;
  turned: IGapTurn;
}

/**
 * Lead a way through a gap: clear up to it, straight through and clear beyond it.
 *
 * A leg next to the gap is cut where the body begins and ends its turn, so the
 * steps between share the turn and the rest of the leg is walked as ever.
 *
 * @param props.roots The root where the way starts and the places that it goes through.
 * @param props.soles The middle between both soles at each of them.
 * @param props.to The first place behind the gap.
 * @param props.facing The heading that the route states at the gap. Along the way when absent.
 * @param props.turning Metres of the way on which the body takes the turn on and off.
 * @param props.underRoot The middle between both soles of a root with a heading.
 * @returns `undefined` where a clearance is needed and neither declared nor measured.
 */
export function leadThroughGap({ gap, roots, soles, to, facing, turning, underRoot, request }: {
  gap: ITravelGap;
  roots: readonly IAutoMovieVector3[];
  soles: readonly IAutoMovieVector3[];
  to: number;
  facing?: number;
  turning: number;
  underRoot: (root: IAutoMovieVector3, heading: number) => IAutoMovieVector3;
  request: Pick<ITravelRequest, "part" | "lengths" | "resolved">;
}): IGapWay | undefined {
  const start: IAutoMovieVector3 = soles[0]!;
  const probe: ReturnType<typeof findClearWay> = findClearWay(start, [soles[to]!], request);
  if (!probe) return undefined;
  const { enters, leaves, heading, turned } = crossGap(
    { gap, from: roots[to - 1]!, to: roots[to]!, facing, turning, underRoot, room: probe.room });

  const before = findClearWay(start, [...soles.slice(1, to), enters], request)!;
  const legs: { to: IAutoMovieVector3; room?: (place: IAutoMovieVector3) => number }[] =
    before.places.map((place: IAutoMovieVector3): IGapWay["legs"][number] => ({ to: place, room: before.room }));
  if (before.refusal) return { legs, refusal: before.refusal, heading, turned };
  /** The places on a leg between which the turn beside its gate is taken, the nearer one first. */
  function cut(gate: IAutoMovieVector3, far: IAutoMovieVector3): IAutoMovieVector3[] {
    const long: number = V.horizontalDistance(gate, far);
    return gap.turn > 0 ? [turning, 2 * turning].filter((off: number): boolean => off < long)
      .map((off: number): IAutoMovieVector3 => V.addScaled(gate, V.subtract(far, gate), off / long)) : [];
  }
  const last = legs.at(-1);
  if (last) legs.splice(-1, 0, ...cut(last.to, legs.at(-2)?.to ?? start).reverse().map((place): typeof last => ({ ...last, to: place })));
  legs.push({ to: leaves, room: (): number => gap.spare });

  const after = findClearWay(leaves, soles.slice(to), request)!;
  for (const place of [...after.places[0] ? cut(leaves, after.places[0]) : [], ...after.places]) legs.push({ to: place, room: after.room });
  return { legs, heading, turned, ...(after.refusal && { refusal: after.refusal }) };
}
