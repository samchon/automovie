import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { connectedCoordinates } from "../least-work/connectedCoordinates";
import type { indexPairs } from "./indexPairs";
import type { prepareContactReserve } from "./prepareContactReserve";

/**
 * Leave of some solids the pairs that one of some bodies belongs to, or `null` when there are none.
 *
 * A pose that moves neither side of a pair can do nothing for it, and its question then does not hold it.
 * When `scope` is given for one solved part, explicit clearance/inside `goal` pairs belonging to other
 * parts are excluded (so they never leak into `kept` separation rows), and kept pairs whose links are
 * unmovable by the part's unknowns are omitted. A statement asks only those unknowns that it lets
 * move, so a thing that a member stops at is not pushed out of its place by the member.
 *
 * @param all Number of the first link of each body, also of those that `solids` leaves out.
 * @param without Bodies whose pairs are left out whatever else they belong to.
 */
export function solidsOf(
  solids: Solids,
  all: Int32Array,
  bodies: ReadonlySet<number>,
  without: ReadonlySet<number> = new Set(),
  required: ReadonlySet<number> = new Set(),
  scope?: ISolidsScope,
): Solids {
  if (solids === null) return null;
  // What a part may move of each statement, and under `null` what it may move at all.
  const moved: Map<number | null, IMovedLinks> = new Map();
  const effectiveUnknowns = (
    statement: number | null,
  ): ISolidsScope["unknowns"] =>
    statement === null
      ? scope!.unknowns
      : commonUnknowns(scope!.unknowns, scope!.reads.statements[statement]!.may);
  const movedFor = (statement: number | null): IMovedLinks => {
    let known: IMovedLinks | undefined = moved.get(statement);
    if (known === undefined)
      moved.set(statement, known = movedLinks(
        scope!.staging,
        effectiveUnknowns(statement),
      ));
    return known;
  };
  const motion = (
    statement: number | null,
    body: number,
    globalLink: number,
  ): number => {
    if (scope === undefined) return bodies.has(body) ? 1 : 0;
    const entry = movedFor(statement).get(body);
    if (entry === undefined) return 0;
    return entry === null ? -1 : entry[globalLink - all[body]!] ?? 0;
  };
  /** The pairs of the links that the part moves and of the statements that it answers. No other one can count. */
  const listed = (
    index: ReturnType<typeof indexPairs>,
  ): NonNullable<Solids>["pairs"] => {
    const numbers: Set<number> = new Set();
    const add = (own: readonly number[] | undefined): void => own?.forEach(
      (number) => numbers.add(number),
    );
    for (const [body, mask] of movedFor(null)) {
      if (all[body]! < 0) continue;
      const { length } = scope!.staging.bodies[body]!.rig.links;
      for (let link: number = 0; link < length; ++link)
        if (mask === null || mask[link] !== 0)
          add(index.byLink.get(all[body]! + link));
    }
    for (const statement of required) add(index.byStatement.get(statement));
    return [...numbers].sort((a, b) => a - b).map(
      (number) => solids.pairs[number]!,
    );
  };
  const read: Set<number> = new Set();
  const pairs: NonNullable<Solids>["pairs"] = (scope?.index === undefined ? solids.pairs : listed(scope.index)).filter((
    { pair, statement },
  ) => {
    if (
      scope !== undefined &&
      statement !== null &&
      scope.staging.statements[statement]?.statement.type === "goal" &&
      !required.has(statement)
    )
      return false;
    const bodyA: number = bodyOfLink(all, pair.a);
    const bodyB: number = bodyOfLink(all, pair.b);
    let counts: boolean = statement !== null && required.has(statement);
    if (!counts && !without.has(bodyA) && !without.has(bodyB)) {
      const a = motion(statement, bodyA, pair.a);
      const b = motion(statement, bodyB, pair.b);
      counts = scope !== undefined && bodyA === bodyB ? a !== b : a !== 0 || b !== 0;
    }
    if (counts) {
      read.add(bodyA);
      read.add(bodyB);
    }
    return counts;
  });
  return pairs.length === 0
    ? null
    : {
        ...solids,
        pairs: scope?.reserve ? pairs.map((one) => scope.reserve!(one, required)) : pairs,
        first: all.map((begin, body) => (read.has(body) ? begin : -1)),
      };
}

/**
 * Mark each link by its nearest movable ancestor, including itself. Two links
 * with the same mark on one body have a fixed relative transform. Zero means
 * stationary and -1 means the free root. A null entry moves rigidly as a whole.
 */
function movedLinks(
  { bodies }: ISolidsScope["staging"],
  unknowns: ISolidsScope["unknowns"],
): IMovedLinks {
  const found: Map<number, Int32Array | null> = new Map();
  const coupled: Map<number, Set<number>> = new Map();
  for (const { body, root, coordinates } of unknowns) {
    const rig: IAutoMovieResolvedRig = bodies[body]!.rig;
    const previous = found.get(body);
    if (coordinates.length === 0 && previous === undefined) {
      if (root) found.set(body, null);
      continue;
    }
    const mask = previous ?? new Int32Array(rig.links.length);
    if (root || previous === null) mask[0] = -1;
    if (rig.couplings.length === 0) {
      for (const coordinate of coordinates) {
        const { link } = rig.coordinates[coordinate]!;
        if (link > 0) mask[link] = link;
      }
    } else {
      const demand = coupled.get(body) ?? new Set<number>();
      for (const coordinate of coordinates) demand.add(coordinate);
      coupled.set(body, demand);
    }
    found.set(body, mask);
  }
  for (const [body, mask] of found) {
    if (mask === null) continue;
    const { rig } = bodies[body]!;
    const demand = coupled.get(body);
    if (demand !== undefined)
      for (const coordinate of connectedCoordinates(rig, demand)) {
        const { link } = rig.coordinates[coordinate]!;
        if (link > 0) mask[link] = link;
      }
    for (let link = 1; link < mask.length; ++link)
      if (mask[link] === 0) mask[link] = mask[rig.links[link]!.parent]!;
  }
  return found;
}

/** The unknowns that two lists share. */
function commonUnknowns(
  own: ISolidsScope["unknowns"],
  others: ISolidsScope["unknowns"],
): ISolidsScope["unknowns"] {
  return own.flatMap(({ body, root, coordinates }) =>
    others.flatMap((other) =>
      other.body !== body
        ? []
        : [
            {
              body,
              root: root && other.root,
              coordinates: coordinates.filter((one) =>
                other.coordinates.includes(one),
              ),
            },
          ],
    ),
  );
}

type IMovedLinks = ReadonlyMap<number, Int32Array | null>;

interface ISolidsScope {
  readonly staging: Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
  readonly reads: Pick<IAutoMovieResolvedReads, "statements">;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
  /** Where each link and statement has its pairs, for solids that several parts ask for. */
  readonly index?: ReturnType<typeof indexPairs>;
  readonly reserve?: ReturnType<typeof prepareContactReserve>;
}

type Solids = AutoMovieKinematicsPoseSolve.IProps["solids"];
