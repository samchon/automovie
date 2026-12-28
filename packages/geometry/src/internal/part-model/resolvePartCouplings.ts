import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { readPartLaw } from "./readPartLaw";

type Path = readonly (string | number)[];
type Law = IAutoMovieGeometryPartCompiled.ILaw;

/**
 * Resolve the couplings of a part-model into the laws and latches that its pose follows.
 *
 * Rejects follower cycles, conflicting drivers (multiple couplings setting one coordinate, or
 * an explicitly `"independent"` joint set as a follower), and `"follower"` joints that no
 * coupling moves. A coupling that a pose alone cannot follow stays in the rig, and one that
 * always binds is told then.
 *
 * @param couplings The couplings in the names of the whole model.
 * @param parentOf The link that carries the link or site of this id, or null for the root.
 * @returns The laws with every leader before its followers, the latches, and the couplings
 *   that the rig keeps.
 */
export function resolvePartCouplings(
  couplings: readonly {
    readonly row: IAutoMovieRigCoupling;
    readonly path: Path;
  }[],
  jointDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  explicitDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  jointPaths: ReadonlyMap<string, Path>,
  channels: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.IChannel>,
  parentOf: (id: string) => string | null,
  issues: ModelIssues,
): {
  readonly laws: readonly Law[];
  readonly latches: readonly IAutoMovieGeometryPartCompiled.ILatch[];
  readonly rigCouplings: readonly IAutoMovieRigCoupling[];
} {
  /** The law that sets each coordinate, with those that only bound it behind. */
  const laws: Map<string, Law[]> = new Map();
  const lawPaths: Map<string, Path> = new Map();
  const bounds: { readonly law: Law; readonly row: IAutoMovieRigCoupling; readonly path: Path }[] = [];
  const latches: IAutoMovieGeometryPartCompiled.ILatch[] = [];
  const rigCouplings: IAutoMovieRigCoupling[] = [];
  /** Every joint that a coupling moves, in a pose or in the rig alone. */
  const moved: Set<string> = new Set();

  const name = ({ of, axis }: IAutoMovieRigCoordinate): string | null =>
    axis === undefined && (jointDrives.has(of) || channels.has(of)) ? of : null;

  for (const { row, path } of couplings) {
    if (row.type === "latch") {
      const { least, most } = row.free;
      if (!(least <= most)) {
        disordered(row.id, "free range", least, most, [...path, "free"]);
        continue;
      }
      const [locked, by] = [name(row.locked), name(row.by)];
      if (locked === null || by === null) keepInRig(row, path);
      else latches.push({ id: row.id, locked, by, free: [least, most] });
      rigCouplings.push(row);
      continue;
    }
    if (row.type === "sum" && !(row.range.least <= row.range.most)) {
      const { least, most } = row.range;
      disordered(row.id, "range", least, most, [...path, "range"]);
      continue;
    }
    const law: Law | null = row.type === "sum" || row.type === "table"
      ? readPartLaw(row, name)
      : null;
    if (law === null) {
      // What binds only at times is a matter of the play, and no pose has a time.
      if (row.type === "loop" || !(row.while || row.at)) keepInRig(row, path);
    } else if (!isExact(law)) bounds.push({ law, row, path });
    else if (laws.has(law.id)) {
      issues.tell(
        "model.assembly",
        "conflict",
        path,
        `Conflicting drivers on coordinate "${law.id}": more than one coupling drives it.`,
        law.id,
      );
      continue;
    } else if (explicitDrives.get(law.id) === "independent") {
      issues.tell(
        "model.assembly",
        "conflict",
        path,
        `Conflicting driver on coordinate "${law.id}": explicitly declared independent yet driven by coupling "${row.id}".`,
        law.id,
      );
      continue;
    } else {
      laws.set(law.id, [law]);
      lawPaths.set(law.id, path);
    }
    for (const joint of followers(row)) moved.add(joint);
    rigCouplings.push(row);
  }

  for (const [jointId, drive] of jointDrives) {
    if (drive === "follower" && !moved.has(jointId)) {
      issues.tell(
        "model.assembly",
        "reference",
        jointPaths.get(jointId) ?? ["joins"],
        `Follower joint "${jointId}" has no coupling law.`,
        jointId,
      );
    }
  }

  for (const id of listCyclic()) laws.delete(id);
  // Two bounds may name each other, as those of two leaves that overlap do. A pose reads the first.
  for (const { law, row, path } of bounds) {
    const seen: Set<string> = new Set();
    if (lawLeaders(law).some((leader) => follows(leader, law.id, seen)))
      keepInRig(row, path);
    else {
      const list: Law[] | undefined = laws.get(law.id);
      if (list) list.push(law);
      else laws.set(law.id, [law]);
    }
  }

  const ordered: Law[] = [];
  const done: Set<string> = new Set();
  for (const id of laws.keys()) order(id);
  return { laws: ordered, latches, rigCouplings };

  function disordered(
    id: string,
    what: string,
    least: number,
    most: number,
    path: Path,
  ): void {
    issues.tell(
      "model.assembly",
      "range",
      path,
      `The ${what} [${least}, ${most}] of the coupling "${id}" is unordered.`,
      least,
    );
  }

  /** Tell a coupling that a pose does not follow. */
  function keepInRig({ type, id }: IAutoMovieRigCoupling, path: Path): void {
    issues.warn(
      "model.assembly",
      "unsupported",
      path,
      `The ${type} coupling "${id}" holds in the rig alone, because a pose of a part-model does not follow this form of it.`,
      id,
      "Read what it moves from a staging, or state a sum or a table between joints of one axis and channels.",
    );
  }

  /** The coordinates that a coupling moves. A loop moves every joint on the way between its ends. */
  function followers(row: IAutoMovieRigCoupling): readonly string[] {
    switch (row.type) {
      case "sum":
        return row.terms.slice(0, 1).map(({ coordinate }) => coordinate.of);
      case "table":
      case "rod":
      case "swing":
        return [row.follower.of];
      case "loop": {
        const [a, b] = [carriers(row.a), carriers(row.b)];
        const setA: ReadonlySet<string> = new Set(a);
        const setB: ReadonlySet<string> = new Set(b);
        return [...a.filter((id) => !setB.has(id)), ...b.filter((id) => !setA.has(id))];
      }
      case "latch":
        return [];
    }
  }

  function carriers(id: string): readonly string[] {
    const found: string[] = [];
    for (let at: string | null = id; at !== null; at = parentOf(at))
      found.push(at);
    return found;
  }

  /** Whether the value of a coordinate reads that of another one, or is the same one. */
  function follows(
    id: string,
    leader: string,
    seen: Set<string> = new Set(),
  ): boolean {
    if (id === leader) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return (laws.get(id) ?? []).some((law) =>
      lawLeaders(law).some((one) => follows(one, leader, seen)),
    );
  }

  /** Tell each cycle of the coordinates that others set, and list its members. */
  function listCyclic(): ReadonlySet<string> {
    const state: Map<string, "visiting" | "done"> = new Map();
    const stack: string[] = [];
    const cyclic: Set<string> = new Set();
    const visit = (id: string): void => {
      const current = state.get(id);
      if (current === "done") return;
      if (current === "visiting") {
        const ring: string[] = [...stack.slice(stack.indexOf(id)), id];
        for (const member of ring) cyclic.add(member);
        issues.tell(
          "model.assembly",
          "cycle",
          lawPaths.get(id) ?? ["rig", "couplings"],
          `Follower cycle through ${ring.join(" -> ")}.`,
          id,
        );
        return;
      }
      state.set(id, "visiting");
      stack.push(id);
      for (const law of laws.get(id) ?? [])
        for (const leader of lawLeaders(law)) visit(leader);
      stack.pop();
      state.set(id, "done");
    };
    for (const id of laws.keys()) visit(id);
    return cyclic;
  }

  function order(id: string): void {
    if (done.has(id)) return;
    done.add(id);
    const own: readonly Law[] = laws.get(id) ?? [];
    for (const law of own) for (const leader of lawLeaders(law)) order(leader);
    ordered.push(...own);
  }
}

/** Whether a law sets its coordinate, and leaves it no room. */
function isExact({ slack }: Law): boolean {
  return slack === undefined || (slack[0] !== null && slack[0] === slack[1]);
}
