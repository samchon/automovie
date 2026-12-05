import { humanBodySurfacePhasesOwnPhases } from "../body-surface-phases/humanBodySurfacePhasesOwnPhases";
import { humanBodySurfaceReadChain } from "../body-surface-read/humanBodySurfaceReadChain";
import { humanBodySurfaceReadEndHeight } from "../body-surface-read/humanBodySurfaceReadEndHeight";
import { humanBodySurfacePhasesArcVertices } from "../body-surface-phases/humanBodySurfacePhasesArcVertices";
import { humanBodySurfaceReadRingVertices } from "../body-surface-read/humanBodySurfaceReadRingVertices";
import type { IAutoMovieHumanBranchEvent, IAutoMovieHumanBranchSplit, IAutoMovieHumanSurfaceContext, IAutoMovieHumanWebResult, IAutoMovieLoftChain } from "@automovie/interface";
import type { AutoMovieHumanBodySurfaceContact } from "../../../generation/AutoMovieHumanBodySurfaceContact";
import { humanBodyWebBuild } from "../../body-anatomy/body-web/humanBodyWebBuild";
import { humanLoftMeshPosition } from "../../loft-sampling/loft-mesh/humanLoftMeshPosition";
import { humanLoftMeshVertices } from "../../loft-sampling/loft-mesh/humanLoftMeshVertices";
import "../../../generation/AutoMovieHumanBodySurfacePhases";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

/**
 * Generate an event's contact ring from its parent and hand out its arcs.
 *
 * The parent's end boundary becomes the whole ring; each child's adjacent
 * end becomes the vertices on its arcs, in ring order. Two children that part
 * at two pinches close across the same span between them, the crotch. Left
 * without vertices every band of both would fan onto its two ends, which
 * shades as a row of dents, so the span takes vertices at the ring's own
 * spacing, shared by both.
 *
 * An event marked as webs (`web`) does not hand out arcs: its children start
 * from their own sections past the webs, and the skin from the ring to those
 * sections, a saddle at every web, is built here by
 * {@link AutoMovieHumanBodyWeb}, each child's end being its own section's
 * vertices in ring order.
 */
export function humanBodySurfaceContact(
  context: IAutoMovieHumanSurfaceContext,
  event: IAutoMovieHumanBranchEvent,
  emitted: IEmitted,
): void {
  const parent: IAutoMovieLoftChain = humanBodySurfaceReadChain(
    context,
    event.parent,
  );
  const parentEnd: "bottom" | "top" =
    event.direction === "down" ? "bottom" : "top";
  const childEnd: "bottom" | "top" =
    event.direction === "down" ? "top" : "bottom";

  const phases: number[] = humanBodySurfacePhasesOwnPhases(
    context,
    parent,
  );
  const ring: number[] = humanBodySurfaceReadRingVertices(
    context,
    parent,
    humanBodySurfaceReadEndHeight(parent, parentEnd),
    phases,
  );
  context.boundaries.set(parent.name + ":" + parentEnd, {
    kind: "own",
    ring,
  });

  const children: IContactChildrenItem[] = event.splits.map(
    (split: IAutoMovieHumanBranchSplit) => ({
      name: split.child,
      arcs: split.arcs.map((arc: [number, number]): number[] =>
        humanBodySurfacePhasesArcVertices(ring, phases, arc),
      ),
    }),
  );

  // Children that start apart from the ring meet it through the webs' own
  // surface, each from its own section.
  if (event.web === true) {
    const built: IAutoMovieHumanWebResult = humanBodyWebBuild({
      mesh: context.mesh,
      coordinates: context.coordinates,
      chain: (name: string): IAutoMovieLoftChain =>
        humanBodySurfaceReadChain(context, name),
      index: (name: string): number => context.indices.get(name)!,
      parent,
      down: event.direction === "down",
      phase: new Map(
        ring.map((v: number, i: number): [number, number] => [v, phases[i]!]),
      ),
      shares: children,
    });
    for (const c of children)
      context.boundaries.set(c.name + ":" + childEnd, {
        kind: "inherited",
        ring: built.rings.get(c.name)!,
      });
    emitted.webs.push(...built.construction);
    return;
  }
  function whole(arcs: number[][]): boolean {
    return arcs.length === 1 && arcs[0]!.length === ring.length;
  }
  function span(arcs: number[][], k: number): [number, number] {
    return [arcs[k]![arcs[k]!.length - 1]!, arcs[(k + 1) % arcs.length]![0]!];
  }
  const spans: Set<string> = new Set(
    children.flatMap((c): string[] =>
      whole(c.arcs)
        ? []
        : c.arcs.map((_: number[], k: number): string =>
            span(c.arcs, k).join(":"),
          ),
    ),
  );
  const spacing: number =
    ring.reduce((sum: number, v: number, i: number): number => {
      const a: [number, number, number] = humanLoftMeshPosition(
        context.mesh,
        v,
      );
      const b: [number, number, number] = humanLoftMeshPosition(
        context.mesh,
        ring[(i + 1) % ring.length]!,
      );
      return sum + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    }, 0) / ring.length;
  const bridges: Map<string, number[]> = new Map();
  function bridge(from: number, to: number): number[] {
    if (!spans.has(`${to}:${from}`)) return [];
    const made: number[] | undefined = bridges.get(`${to}:${from}`);
    if (made !== undefined) return [...made].reverse();
    const a: [number, number, number] = humanLoftMeshPosition(
      context.mesh,
      from,
    );
    const b: [number, number, number] = humanLoftMeshPosition(
      context.mesh,
      to,
    );
    const inner: number =
      Math.round(
        Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / spacing,
      ) - 1;
    const points: [number, number, number][] = Array.from(
      { length: Math.max(0, inner) },
      (_: unknown, i: number): [number, number, number] => {
        const f: number = (i + 1) / (inner + 1);
        return [
          a[0] + f * (b[0] - a[0]),
          a[1] + f * (b[1] - a[1]),
          a[2] + f * (b[2] - a[2]),
        ];
      },
    );
    points.forEach((): void => {
      context.coordinates.push(Infinity, Infinity, Infinity);
    });
    const vertices: number[] = humanLoftMeshVertices(
      context.mesh,
      points,
    );
    bridges.set(`${from}:${to}`, vertices);
    return vertices;
  }
  for (const c of children)
    context.boundaries.set(c.name + ":" + childEnd, {
      kind: "inherited",
      ring: whole(c.arcs)
        ? c.arcs[0]!
        : c.arcs.flatMap((arc: number[], k: number): number[] => [
            ...arc,
            ...bridge(...span(c.arcs, k)),
          ]),
    });

  // A pinch of a span left as a slit lies on the parent and on both
  // children at once, where the skin turns: its normal is its faces' own,
  // not the parent's surface it would otherwise take.
  for (const c of children)
    if (!whole(c.arcs))
      c.arcs.forEach((_: number[], k: number): void => {
        for (const v of span(c.arcs, k)) emitted.pinned.add(v);
      });
}

type IEmitted = AutoMovieHumanBodySurfaceContact.IEmitted;

interface IContactChildrenItem {
  name: string;
  arcs: number[][];
}
