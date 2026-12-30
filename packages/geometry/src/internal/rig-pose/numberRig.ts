import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IRigLayout } from "../rig-reading/IRigLayout";
import type { IRigNames } from "../rig-reading/IRigNames";
import { layRigOut } from "../rig-reading/layRigOut";
import { narrowCoordinate } from "../rig-reading/narrowCoordinate";
import { numberRigNames } from "../rig-reading/numberRigNames";
import { openReport } from "../rig-reading/openReport";
import { writeRigRod } from "../rig-reading/writeRigRod";
import { writeRigSum } from "../rig-reading/writeRigSum";
import { writeRigSwing } from "../rig-reading/writeRigSwing";
import { writeRigTable } from "../rig-reading/writeRigTable";
import type { INumberedRig } from "./INumberedRig";
import { prepareRigNumbers } from "./prepareRigNumbers";

/**
 * Give the links, coordinates and couplings of a rig their numbers, for a reader of poses.
 *
 * It tests nothing. A link that the joints do not join to the root, and a coupling that names
 * what the rig does not have, are left out. So are a loop, a latch and a tie that binds for a
 * while or one way: what they do depends on what came before, and no single pose tells that.
 * Whoever admits the rig tells all of it.
 */
export function numberRig(rig: IAutoMovieRig): INumberedRig {
  return prepareNumberedRig(rig).rig;
}

/** Share the layout's coordinate index with the poser that consumes it. */
export function prepareNumberedRig(rig: IAutoMovieRig): {
  rig: INumberedRig;
  numberOf: ReturnType<typeof prepareRigNumbers>;
} {
  const names: IRigNames = numberRigNames(rig, openReport());
  const layout: IRigLayout = layRigOut(rig, names, orderLinks(rig, names));
  const { links, numbers } = layout;
  const numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(
    layout.coordinates,
    numbers,
  );
  const coordinates: readonly IAutoMovieResolvedCoordinate[] = layout.coordinates.map(
    (one, number) => {
      const freedom = layout.freedoms[number];
      const by: IAutoMovieRigCoordinate | undefined = freedom?.rangeBy?.coordinate;
      return narrowCoordinate(one, freedom, by ? numberOf(by) : -1);
    },
  );
  const shareById: ReadonlyMap<
    string,
    NonNullable<IAutoMovieRig["shares"]>[number]
  > = new Map((rig.shares ?? []).map((share) => [share.id, share]));
  const numbered: INumberedRig = {
    rig,
    links,
    coordinates,
    couplings: (rig.couplings ?? []).flatMap((coupling) => {
      const read: IAutoMovieResolvedRig.ICoupling | null = readCoupling(
        coupling,
      );
      return read ? [read] : [];
    }),
  };

  return { rig: numbered, numberOf };

  /** Numbers of a coordinate, or of all parts of a share. Empty when nothing has the name. */
  function find(name: IAutoMovieRigCoordinate): readonly number[] {
    const share = shareById.get(name.of);
    const parts: readonly IAutoMovieRigCoordinate[] = share
      ? share.parts.map(({ coordinate }) => coordinate)
      : [name];
    const found: readonly number[] = parts.map(numberOf);
    return found.includes(-1) ? [] : found;
  }

  function readCoupling(
    coupling: IAutoMovieRigCoupling,
  ): IAutoMovieResolvedRig.ICoupling | null {
    if (coupling.type === "loop" || coupling.type === "latch") return null;
    if (
      coupling.while ||
      coupling.at ||
      ("oneWay" in coupling &&
      coupling.oneWay)
    )
      return null;
    if (coupling.type === "sum") {
      const { terms, holds } = coupling;
      const counted: readonly (readonly writeRigSum.ICounted[])[] = terms.map(
        ({ coordinate, times }, term) => {
          const by: readonly number[] = times ? find(times) : [-1];
          return find(coordinate).flatMap((number) =>
            by.map((other) => ({ number, term, times: other })),
          );
        },
      );
      if (counted.some((term) => term.length === 0)) return null;
      const held: number = holds ? numberOf(holds) : -1;
      return writeRigSum(coupling, counted.flat(), held < 0 ? null : held);
    }
    const follower: number = numberOf(coupling.follower);
    if (follower < 0) return null;
    if (coupling.type === "swing") {
      const ball: number | undefined = numbers.get(coupling.ball)?.find(
        (one) => coordinates[one]!.motion === "swing-x",
      );
      return ball === undefined
        ? null
        : writeRigSwing(coupling, ball, follower);
    }
    const leader: number = numberOf(coupling.leader);
    if (leader < 0) return null;
    return coupling.type === "table"
      ? writeRigTable(coupling, leader, follower)
      : writeRigRod(coupling, leader, follower);
  }
}

/**
 * The links that hang on the first one that no joint carries, depth first, by their numbers.
 *
 * Only the first joint that leads to a link carries it. So each link stands there once, whatever
 * ring the joints close.
 */
function orderLinks(
  { links, joints = [] }: IAutoMovieRig,
  { frames }: IRigNames,
): readonly number[] {
  const numberOf = (id: string): number => {
    const found = frames.get(id);
    return found?.kind === "link" ? found.index : -1;
  };
  const carried: Set<number> = new Set();
  const behind: Map<number, number[]> = new Map();
  for (const { parent, child } of joints) {
    const [above, below]: readonly [number, number] = [
      numberOf(parent),
      numberOf(child),
    ];
    if (below < 0 || carried.has(below)) continue;
    carried.add(below);
    if (behind.has(above)) behind.get(above)!.push(below);
    else behind.set(above, [below]);
  }
  const root: number = links.findIndex(
    ({ id }, link) => numberOf(id) === link && !carried.has(link),
  );
  const order: number[] = [];
  const open: number[] = root < 0 ? [] : [root];
  while (open.length > 0) {
    const link: number = open.pop()!;
    order.push(link);
    for (const child of (behind.get(link) ?? []).reverse()) open.push(child);
  }
  return order;
}
