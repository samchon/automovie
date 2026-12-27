import type {
  IAutoMovieModelCoupling,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { readJointLaw } from "../articulated-rig/readJointLaw";
import type { ModelIssues } from "../model-runtime/ModelIssues";

/**
 * Resolve part-assembly rig couplings into executable follower laws and latch locks.
 *
 * Rejects follower cycles, conflicting drivers (multiple couplings claiming one
 * coordinate, or an explicitly `"independent"` joint driven as a follower), and
 * `"follower"` joints missing any coupling law. Preserves latched joint identities.
 */
export function resolvePartCouplings(
  couplings: readonly {
    readonly coupling: IAutoMovieModelCoupling;
    readonly path: readonly (string | number)[];
    readonly mapId: (local: string) => string | null;
  }[],
  jointDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  explicitDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  jointPaths: ReadonlyMap<string, readonly (string | number)[]>,
  channels: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.IChannel>,
  issues: ModelIssues,
): {
  readonly laws: readonly IJointLaw[];
  readonly latches: readonly IAutoMovieGeometryPartCompiled.ILatch[];
  readonly rigCouplings: readonly IAutoMovieRigCoupling[];
} {
  const lawMap: Map<string, IJointLaw> = new Map();
  const lawPaths: Map<string, readonly (string | number)[]> = new Map();
  const latches: IAutoMovieGeometryPartCompiled.ILatch[] = [];
  const rigCouplings: IAutoMovieRigCoupling[] = [];

  for (const { coupling, path, mapId } of couplings) {
    if (coupling.type === "latch") {
      const locked: string | null = mapId(coupling.locked.of);
      const by: string | null = mapId(coupling.by.of);
      if (locked === null) {
        issues.tell(
          "model.assembly",
          "reference",
          [...path, "locked"],
          `Unknown locked coordinate "${coupling.locked.of}" in latch "${coupling.id}".`,
          coupling.locked.of,
        );
        continue;
      }
      if (by === null || (!jointDrives.has(by) && !channels.has(by))) {
        issues.tell(
          "model.assembly",
          "reference",
          [...path, "by"],
          `Unknown latch control coordinate "${coupling.by.of}" in latch "${coupling.id}".`,
          coupling.by.of,
        );
        continue;
      }
      if (coupling.free.least <= coupling.free.most) {
        latches.push({
          id: coupling.id,
          locked,
          by,
          free: [coupling.free.least, coupling.free.most],
        });
        rigCouplings.push({
          ...coupling,
          locked: { ...coupling.locked, of: locked },
          by: { ...coupling.by, of: by },
        });
      } else {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "free"],
          `Latch "${coupling.id}" free range [${coupling.free.least}, ${coupling.free.most}] is unordered.`,
          coupling.free.least,
        );
      }
      continue;
    }

    if (coupling.type === "sum" || coupling.type === "table") {
      let missing: boolean = false;
      const law: IJointLaw | null = readJointLaw(
        coupling,
        ({ of: local, axis }): string | null => {
          const mapped: string | null = mapId(local);
          if (mapped === null) {
            missing = true;
            issues.tell(
              "model.assembly",
              "reference",
              path,
              `Unknown coordinate "${local}" in coupling "${coupling.id}".`,
              local,
            );
          }
          return axis === undefined ? mapped : null;
        },
      );
      if (missing) continue;
      if (law === null) {
        leaveOut(coupling, path);
        continue;
      }
      if (lawMap.has(law.id)) {
        issues.tell(
          "model.assembly",
          "conflict",
          path,
          `Conflicting drivers on coordinate "${law.id}": more than one coupling drives it.`,
          law.id,
        );
        continue;
      }
      if (explicitDrives.get(law.id) === "independent") {
        issues.tell(
          "model.assembly",
          "conflict",
          path,
          `Conflicting driver on coordinate "${law.id}": explicitly declared independent yet driven by coupling "${coupling.id}".`,
          law.id,
        );
        continue;
      }
      lawMap.set(law.id, law);
      lawPaths.set(law.id, path);
      rigCouplings.push(remapRigCoupling(coupling, mapId));
      continue;
    }

    leaveOut(coupling, path);
  }

  for (const [jointId, drive] of jointDrives) {
    if (drive === "follower" && !lawMap.has(jointId)) {
      issues.tell(
        "model.assembly",
        "reference",
        jointPaths.get(jointId) ?? ["joins"],
        `Follower joint "${jointId}" has no coupling law.`,
        jointId,
      );
    }
  }

  const ordered: IJointLaw[] = [];
  const state: Map<string, "visiting" | "done"> = new Map();
  const stack: string[] = [];
  const cyclic: Set<string> = new Set();

  for (const id of lawMap.keys()) visit(id);

  return { laws: ordered, latches, rigCouplings };

  /** Tell a coupling that no part-model follows yet. */
  function leaveOut(
    { type, id }: IAutoMovieModelCoupling,
    path: readonly (string | number)[],
  ): void {
    issues.warn(
      "model.assembly",
      "unsupported",
      path,
      `The ${type} coupling "${id}" is left out, because a part-model does not read this form of it.`,
      id,
      "State the coupling as a latch, or as a sum or a table that always binds.",
    );
  }

  function visit(id: string): void {
    const current = state.get(id);
    if (current === "done") return;
    if (current === "visiting") {
      const start: number = stack.indexOf(id);
      const ring: string[] = [...stack.slice(start), id];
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
    const law: IJointLaw | undefined = lawMap.get(id);
    if (!law) return;
    state.set(id, "visiting");
    stack.push(id);
    for (const leader of lawLeaders(law)) {
      if (lawMap.has(leader)) visit(leader);
    }
    stack.pop();
    state.set(id, "done");
    if (!cyclic.has(id)) ordered.push(law);
  }
}

function remapRigCoupling(
  coupling: Extract<IAutoMovieModelCoupling, { readonly type: "sum" | "table" }>,
  mapId: (local: string) => string | null,
): IAutoMovieRigCoupling {
  if (coupling.type === "table") {
    return {
      ...coupling,
      leader: {
        ...coupling.leader,
        of: mapId(coupling.leader.of) ?? coupling.leader.of,
      },
      follower: {
        ...coupling.follower,
        of: mapId(coupling.follower.of) ?? coupling.follower.of,
      },
    };
  }
  return {
    ...coupling,
    terms: coupling.terms.map((term) => ({
      ...term,
      coordinate: {
        ...term.coordinate,
        of: mapId(term.coordinate.of) ?? term.coordinate.of,
      },
      ...(term.times
        ? {
            times: {
              ...term.times,
              of: mapId(term.times.of) ?? term.times.of,
            },
          }
        : {}),
    })),
    ...(coupling.holds
      ? {
          holds: {
            ...coupling.holds,
            of: mapId(coupling.holds.of) ?? coupling.holds.of,
          },
        }
      : {}),
  };
}
