import type { IAutoMovieHumanBranchEvent, IAutoMovieHumanBranchSplit, IAutoMovieHumanSurfaceContext, IAutoMovieHumanWebResult, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import "../../../generation/AutoMovieHumanBodySurfacePhases";
import "../../../generation/AutoMovieHumanBodySurfaceRead";
import { AutoMovieHumanBodyWeb } from "../../../generation/AutoMovieHumanBodyWeb";
import { collectHumanContactOwnedPhases, readHumanContactChain, readHumanContactEndHeight, sampleHumanContactArcVertices, sampleHumanContactRingVertices } from "../AutoMovieHumanBodySurfaceContactData";
import type { AutoMovieHumanBodySurfaceContact } from "../../../generation/AutoMovieHumanBodySurfaceContact";

export function contact(
  context: IAutoMovieHumanSurfaceContext,
  event: IAutoMovieHumanBranchEvent,
  emitted: IEmitted,
): void {
  const parent: IAutoMovieLoftChain = readHumanContactChain(
    context,
    event.parent,
  );
  const parentEnd: "bottom" | "top" =
    event.direction === "down" ? "bottom" : "top";
  const childEnd: "bottom" | "top" =
    event.direction === "down" ? "top" : "bottom";

  const phases: number[] = collectHumanContactOwnedPhases(
    context,
    parent,
  );
  const ring: number[] = sampleHumanContactRingVertices(
    context,
    parent,
    readHumanContactEndHeight(parent, parentEnd),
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
        sampleHumanContactArcVertices(ring, phases, arc),
      ),
    }),
  );

  // Children that start apart from the ring meet it through the webs' own
  // surface, each from its own section.
  if (event.web === true) {
    const built: IAutoMovieHumanWebResult = AutoMovieHumanBodyWeb.build({
      mesh: context.mesh,
      coordinates: context.coordinates,
      chain: (name: string): IAutoMovieLoftChain =>
        readHumanContactChain(context, name),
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
      const a: [number, number, number] = AutoMovieHumanLoftMesh.position(
        context.mesh,
        v,
      );
      const b: [number, number, number] = AutoMovieHumanLoftMesh.position(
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
    const a: [number, number, number] = AutoMovieHumanLoftMesh.position(
      context.mesh,
      from,
    );
    const b: [number, number, number] = AutoMovieHumanLoftMesh.position(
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
    const vertices: number[] = AutoMovieHumanLoftMesh.vertices(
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
