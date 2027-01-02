import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import type { IReadSource } from "./IReadSource";
import type { IStatementSources } from "./IStatementSources";
import type { ResolvedAtom } from "./ResolvedAtom";
import { addBodyEnds } from "./addBodyEnds";
import { addFrameEnds } from "./addFrameEnds";
import { addMeasures } from "./addMeasures";
import { addSetEnds } from "./addSetEnds";
import { coordinateUnknowns } from "./coordinateUnknowns";
import { openSource } from "./openSource";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { trailsFrame } from "./trailsFrame";

/**
 * Tell what a statement compares, and which of it may move for the statement.
 *
 * Between two frames nobody goes to the other unless the author says who leads. The follower of a
 * table goes to a leader of which alone something is asked. A goal and a path of a frame go to
 * their target, which does not come along. An addition on a frame moves that frame, and not the one
 * in whose axes it does so. A frame with a delay goes to nothing.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function readSources(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  resolved: IAutoMovieResolvedStatement,
  atoms: readonly ResolvedAtom[],
  wished: (body: number) => boolean,
  ownersOf: ReturnType<typeof prepareSolidOwners> = prepareSolidOwners(),
): IStatementSources {
  const { statement, frames, sets, bodies } = resolved;
  const sources: IStatementSources = {
    compared: [],
    named: [],
    moved: null,
    lets: "none",
    statements: new Set<number>(),
    loose: new Set<number>(),
    masses: new Set<number>(),
    carried: new Set<number>(),
  };
  switch (statement.type) {
    case "relation": {
      const source: IReadSource = openSource(sources.compared);
      addFrameEnds(staging, sources, source, frames[0]!);
      addFrameEnds(staging, sources, source, frames[1]!);
      sources.lets = "all";
      const free: readonly IAutoMovieResolvedFrame[] = frames
        .slice(0, 2)
        .filter((frame) => trailsFrame(frame) === false);
      if (free.length === 1) goes(free);
      else if (
        (statement.lead === 0 || statement.lead === 1) &&
        canMeetAlone(staging, frames[statement.lead]!, statement)
      )
        goes([frames[statement.lead]!]);
      break;
    }
    case "coupling": {
      // A direction is read between the frames of its relation, and the coordinates by themselves.
      const source: IReadSource = openSource(sources.compared);
      const leader: IReadSource = { ends: [], unknowns: [], world: false };
      const follower: IReadSource = { ends: [], unknowns: [], world: false };
      for (const atom of atoms) {
        if (atom.path[0] !== "tie") continue;
        const side: IReadSource | null = atom.path[1] === "leader"
          ? leader
          : atom.path[1] === "follower"
            ? follower
            : null;
        addNamed(source, atom);
        if (side) addNamed(side, atom);
        if (atom.type !== "statement") continue;
        sources.statements.add(atom.statement);
        const { statement: named, frames: ends } = staging.statements[atom.statement]!;
        if (named.type !== "relation") continue;
        const between: IReadSource = openSource(sources.compared);
        for (const frame of ends.slice(0, 2)) {
          addFrameEnds(staging, sources, between, frame);
          if (side) addFrameEnds(staging, sources, side, frame);
        }
      }
      sources.lets = "all";
      // A leader that has a way of its own keeps it. Without one, what moves the follower moves the leader.
      if (
        bodiesOf(roots, leader).some(wished) &&
        !bodiesOf(roots, follower).some(wished)
      ) {
        sources.moved = follower;
        sources.lets = "moved";
      }
      break;
    }
    case "goal":
      sources.lets = "all";
      if (statement.aim.type === "measure") {
        addMeasures(staging, roots, sources, ownersOf, atoms.filter((
        { path },
      ): boolean => path[0] === "aim"));
        // When a measure references a target-only end (such as `toward` of an `aimed` frame or a
        // delayed frame) alongside movable ends, let only the non-target ends move for it.
        const hasTarget: boolean = sources.compared.some(({ ends }) =>
          ends.some((end) => end.target),
        );
        if (
          hasTarget &&
          sources.compared.every(({ unknowns }) => unknowns.length === 0)
        ) {
          const movingEnds: IReadSource["ends"] = sources.compared.flatMap(
            ({ ends }) => ends.filter((end) => end.target === false),
          );
          if (movingEnds.length > 0) {
            sources.moved = { ends: movingEnds, unknowns: [], world: false };
            sources.lets = "moved";
          }
        }
      } else {
        const source: IReadSource = openSource(sources.compared);
        addFrameEnds(staging, sources, source, frames[0]!, true);
        addFrameEnds(staging, sources, source, frames[1]!);
        goes([frames[1]!]);
      }
      break;
    case "path": {
      const source: IReadSource = openSource(sources.compared);
      sources.lets = "all";
      if (statement.course.type === "rate") {
        addCoordinates(source, "course");
        break;
      }
      addFrameEnds(staging, sources, source, frames[0]!);
      addFrameEnds(staging, sources, source, frames[1]!, true);
      // The bodies of a route are those on whose surface it lies, seen along the vertical.
      if (
        statement.course.type === "route" &&
        statement.course.onto !== undefined
      ) {
        source.world = true;
        for (const body of bodies)
          addBodyEnds(source, body, ownersOf(staging.bodies[body]!.rig).links, true);
      }
      goes([frames[0]!]);
      break;
    }
    case "keys":
      addCoordinates(openSource(sources.compared), "keys");
      sources.lets = "all";
      break;
    case "base": {
      addCoordinates(openSource(sources.compared), "keys");
      if (statement.phasePose !== undefined) {
        const bodyIdx: number = bodies[0]!;
        const bodyRig = staging.bodies[bodyIdx]!.rig;
        const coordSet = new Set<number>();
        const linkById = new Map<string, number>();
        for (let i: number = 0; i < bodyRig.links.length; ++i)
          linkById.set(bodyRig.links[i]!.id, i);
        const coupledFollowers = new Set<number>(
          listLedCoordinates(bodyRig).map(({ follower }) => follower),
        );
        for (let i: number = 0; i < statement.phasePose.chains.length; ++i) {
          const ch = statement.phasePose.chains[i]!;
          for (const linkId of [ch.upper, ch.bend, ch.end]) {
            const li: number | undefined = linkById.get(linkId);
            if (li === undefined) continue;
            const meta = bodyRig.links[li]!;
            for (let k: number = 0; k < meta.count; ++k) {
              const ci: number = meta.first + k;
              const coord = bodyRig.coordinates[ci]!;
              if (coord.least !== coord.most && !coupledFollowers.has(ci)) coordSet.add(ci);
            }
          }
        }
        for (let k: number = 0; k < statement.phasePose.keys.length; ++k) {
          const key = statement.phasePose.keys[k]!;
          const channels = key.channels;
          if (channels !== undefined) {
            for (let c: number = 0; c < channels.length; ++c) {
              const ch = channels[c]!;
              const axis: string | null = ch.axis ?? null;
              for (let ci: number = 0; ci < bodyRig.coordinates.length; ++ci) {
                const coord = bodyRig.coordinates[ci]!;
                if (coord.of === ch.of && coord.axis === axis) {
                  if (coord.least !== coord.most) coordSet.add(ci);
                  break;
                }
              }
            }
          }
          const aims = key.aims;
          if (aims !== undefined) {
            for (let a: number = 0; a < aims.length; ++a) {
              const li: number | undefined = linkById.get(aims[a]!.link);
              if (li === undefined) continue;
              const meta = bodyRig.links[li]!;
              for (let m: number = 0; m < meta.count; ++m) {
                const ci: number = meta.first + m;
                const coord = bodyRig.coordinates[ci]!;
                if (coord.least !== coord.most && !coupledFollowers.has(ci)) coordSet.add(ci);
              }
            }
          }
        }
        if (coordSet.size > 0) {
          const coordSource: IReadSource = openSource(sources.compared);
          const baseUnknown: number = roots[bodyIdx]! + 1;
          for (const ci of coordSet) coordSource.unknowns.push(baseUnknown + ci);
        }
        if (statement.phasePose.writesRoot || statement.phasePose.support !== undefined) {
          const rootSource: IReadSource = openSource(sources.compared);
          if (statement.phasePose.writesRoot) rootSource.unknowns.push(roots[bodyIdx]!);
          if (statement.phasePose.support === undefined) {
            rootSource.world = true;
          } else {
            const supportIdx: number = statement.root?.in !== undefined ? 1 : 0;
            if (frames[supportIdx] !== undefined)
              addFrameEnds(staging, sources, rootSource, frames[supportIdx]!, true);
          }
        }
      }
      if (statement.root === undefined) break;
      const source: IReadSource = openSource(sources.compared);
      source.unknowns.push(roots[bodies[0]!]!);
      if (frames[0] === undefined) source.world = true;
      else addFrameEnds(staging, sources, source, frames[0], true);
      break;
    }
    case "lock":
      addCoordinates(openSource(sources.compared), "coordinates");
      addMeasures(
        staging,
        roots,
        sources,
        ownersOf,
        atoms.filter(({ path }): boolean => path[0] === "while"),
      );
      break;
    case "condition":
      addMeasures(staging, roots, sources, ownersOf, atoms);
      break;
    case "addition":
      statement.on.forEach((_, target: number): void => {
        const source: IReadSource = openSource(sources.compared);
        for (const atom of atoms)
          if (
          atom.path[0] === "on" && atom.path[1] === target
        )
          addNamed(source, atom);
      });
      addCoordinates(openSource(sources.compared), "law");
      addMeasures(
        staging,
        roots,
        sources,
        ownersOf,
        atoms.filter(({ path }): boolean => path[0] === "follows"),
      );
      // A coordinate takes its addition as it is, so nothing has to give way for it.
      goes(
        atoms.flatMap(
          (atom) => (atom.type === "frame" && atom.path[0] === "on" && atom.path[2] === "frame"
            ? [atom.frame]
            : []),
        ),
      );
      break;
    case "influence":
      for (const atom of atoms)
        if (atom.type === "frame") addNamed(openSource(sources.named), atom);
      break;
    case "meeting": {
      const { law } = statement;
      if (law.type !== "clear" && law.type !== "solid") break;
      // The gap depends on both sides. A solid contact can stop only the side
      // named by moves, even when the bodies occur in the opposite order.
      const moves = law.type === "solid" ? law.moves : undefined;
      const source = openSource(sources.compared);
      addSetEnds(staging, sources.carried, source, sets[0]!, ownersOf);
      const split = source.ends.length;
      addSetEnds(staging, sources.carried, source, sets[1]!, ownersOf);
      if (moves === undefined) sources.lets = "all";
      else if (moves !== "none") {
        sources.lets = "moved";
        sources.moved = {
          ends: moves === "a" ? source.ends.slice(0, split) : source.ends.slice(split),
          unknowns: [], world: false,
        };
      }
      break;
    }
    case "cut":
    case "instant":
    case "manner":
    case "release":
    case "replace":
    case "set":
    case "shape":
      break;
  }
  return sources;

  /** Let only these frames go, each to what it is compared with. */
  function goes(going: readonly IAutoMovieResolvedFrame[]): void {
    const moved: IReadSource = { ends: [], unknowns: [], world: false };
    for (const frame of going) addFrameEnds(staging, sources, moved, frame);
    // What is a target here belongs to a frame with a delay.
    sources.moved = {
      ...moved,
      ends: moved.ends.filter(({ target }) => target === false),
    };
    sources.lets = "moved";
  }

  function addCoordinates(source: IReadSource, field: string): void {
    for (const atom of atoms)
      if (
      atom.path[0] === field &&
      atom.type === "coordinate"
    )
      addNamed(source, atom);
  }

  function addNamed(source: IReadSource, atom: ResolvedAtom): void {
    if (atom.type === "coordinate")
      source.unknowns.push(...coordinateUnknowns(staging, roots, atom.use));
    if (atom.type === "frame")
      addFrameEnds(staging, sources, source, atom.frame);
  }
}

/** Numbers of the bodies that own what a source reads. */
function bodiesOf(
  roots: Int32Array,
  { ends, unknowns }: IReadSource,
): readonly number[] {
  return [
    ...ends.map(({ body }) => body),
    ...unknowns.map((unknown) => {
      let low: number = 0;
      let high: number = roots.length - 1;
      while (high - low > 1) {
        const middle: number = (high + low) >>> 1;
        if (roots[middle]! > unknown) high = middle;
        else low = middle;
      }
      return low;
    }),
  ];
}

const FRAME_DIRECTIONS = ["x", "y", "z", "turnX", "turnY", "turnZ"] as const;

/**
 * Whether a led frame on its own has enough degrees of freedom to meet every constrained
 * direction of a frame relation. A fixed body whose kinematic chain has fewer movable
 * coordinates than held directions (such as a 1-DOF bowstring or hinged door) constrains
 * its leader back, so both sides must remain open in `may`.
 */
function canMeetAlone(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
  relation: Extract<
    IAutoMovieResolvedStatement["statement"],
    { readonly type: "relation" }
  >,
): boolean {
  if (relation.meet !== "frames" || frame.type !== "fixed" || frame.body < 0)
    return true;
  const body = staging.bodies[frame.body]!;
  if (!body.fixed) return true;
  const { links, coordinates } = body.rig;
  let degrees: number = 0;
  for (let at: number = frame.link; at >= 0; at = links[at]!.parent) {
    const { first, count } = links[at]!;
    for (let c: number = first; c < first + count; ++c)
      if (coordinates[c]!.least !== coordinates[c]!.most) ++degrees;
  }
  const held: number = FRAME_DIRECTIONS.filter(
    (name) => relation.hold?.[name]?.type !== "open",
  ).length;
  return degrees >= held;
}
