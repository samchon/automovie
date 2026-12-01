import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitBand,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieConstructionSplitSeam,
  IAutoMovieConstructionState,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConstructionSplitBand } from "../../AutoMovieEngineConstructionSplitBand";
import { AutoMovieEngineConstructionSplitCompose } from "../../AutoMovieEngineConstructionSplitCompose";
import { AutoMovieEngineConstructionSplitEdge } from "../../AutoMovieEngineConstructionSplitEdge";
import { AutoMovieConstructionSplitHost } from "../AutoMovieConstructionSplitHost";
import { AutoMovieEngineConstructionSplitSeam } from "../../AutoMovieEngineConstructionSplitSeam";
import { AutoMovieEngineConstructionState } from "../../AutoMovieEngineConstructionState";
import { AutoMovieEngineConstructionViews } from "../../AutoMovieEngineConstructionViews";
import { AutoMovieEngineLoftAdmissionError } from "../../AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftFrame } from "../../AutoMovieEngineLoftFrame";
import { AutoMovieEngineSolidMesh } from "../../AutoMovieEngineSolidMesh";
import { AutoMovieEngineSolidVector } from "../../AutoMovieEngineSolidVector";
import { AutoMovieEngineLoftChain } from "../../AutoMovieEngineLoftChain";
import { AutoMovieEngineSolidBody } from "../../AutoMovieEngineSolidBody";

/*
 * Realize a split (`IAutoMovieConstructionSplit`): the host's open end divided
 * by the seam chord into both children's loops, each spanned to its child's
 * rail by a band (`AutoMovieEngineConstructionSplitBand`), all sharing their boundary
 * vertices.
 *
 * Steps: walk the host and admit its end (realized, no pole there, not already
 * cut); take the checkpoint; build the curved seam once when a profile is
 * declared (`AutoMovieEngineConstructionSplitSeam`, refused with the split's
 * diagnostic before either child is lofted); walk both children and admit each
 * face and rail (realized after the checkpoint, the rail inside its domain, the
 * rail's side not already cut); build both bands; then add to the body, in one
 * step, the ring vertices on the host's end (both arcs, the seam's two corners
 * shared), the chord's inner vertices (evaluated on band 0, shared by band 1),
 * each child's rail vertices, both band faces with their two station-end
 * cycles, the host's end cycle and each child's rail cycle, every segment
 * naming the face across it. The bands' chains and surfaces join the
 * realization's chains and surfaces, so every consumer of a chain (the skin, a
 * later join or trim naming a band) reads them as any face.
 *
 * A broken premise restores the checkpoint and records one diagnostic under the
 * split's name: both children, both bands and the host's end stand as they
 * were, since one child alone would leave the shared chord open. A foreign
 * error restores the checkpoint and propagates unchanged.
 */
export function constructionSplitRealize(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (node: string, contract: string, detail: string) => void,
): void {
  if ((node.outer ?? []).length > 0)
    return fan(node, body, state, walk, report);
  walk(node.host);
  const hostIndex: number | undefined = state.faces.get(node.hostFace);
  const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
    node.hostFace,
  );
  if (hostIndex === undefined || hostChain === undefined)
    return report(
      node.name,
      "host face",
      `the host face ${node.hostFace} was not realized`,
    );
  const hostKind: "start" | "end" = node.hostEnd === "bottom" ? "start" : "end";
  if (
    node.hostCut === undefined &&
    AutoMovieEngineLoftChain.closed(hostChain, node.hostEnd)
  )
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end closes in a pole`,
    );
  if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end is already cut away or shared`,
    );
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    AutoMovieEngineConstructionState.snap(body, state);

  /*
   * Keep the diagnostic while discarding every post-checkpoint effect.
   */
  function fail(detail: string): void {
    report(node.name, "split", detail);
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
  }
  try {
    const n: number = node.count;
    const m: number = n / 2;
    const turn: number = 2 * Math.PI;
    function clock(k: number): number {
      return (turn * k) / n;
    }
    const hostFace: IAutoMovieSolidBody.IFace = body.faces[hostIndex]!;
    const nativeHost: IAutoMovieSolidSurface = hostFace.surface;
    const hostInto: 1 | -1 = node.hostEnd === "bottom" ? -1 : 1;

    // The end section's normal out of the host: the stations advance along
    // `v x u` of a section's frame (`AutoMovieEngineLoftFrame`), so the outward
    // normal at the last station is `v x u` and at the first its negative.
    const layer: IAutoMovieLoftChain.ILayer =
      hostChain.layers[
        node.hostEnd === "bottom" ? 0 : hostChain.layers.length - 1
      ]!;
    const frame: IAutoMovieLoftSectionFrame =
      layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y);
    const endNormal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(frame.v, frame.u),
        hostInto,
      ),
    );
    const hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null =
      AutoMovieEngineConstructionSplitCompose.basis(frame, hostInto);
    const cutResult: IAutoMovieResult<AutoMovieConstructionSplitHost.IBoundary> | undefined =
      node.hostCut === undefined
        ? undefined
        : AutoMovieConstructionSplitHost.create(
            node.hostCut,
            hostFace,
            hostChain,
            hostBasis,
            hostInto,
            n,
          );
    if (cutResult !== undefined && !cutResult.success)
      return fail(`host cut: ${cutResult.reason}`);
    const cut: AutoMovieConstructionSplitHost.IBoundary | undefined = cutResult?.value;
    const normal: AutoMovieVector3Tuple | null = cut?.normal ?? endNormal;
    if (normal === null) return fail("the host's end section has no plane");
    const host: IAutoMovieSolidSurface = cut?.surface ?? nativeHost;
    const hostStation: number =
      cut === undefined
        ? AutoMovieEngineLoftChain.station(hostChain, node.hostEnd)
        : 0;
    const hostAt: (phi: number) => number =
      cut?.at ?? ((): number => hostStation);

    // A composed end: the children are lofted first, and the forks, the seam plane's bisector and both rails follow from their skins.
    let admitted: IFace[] | undefined;
    let derived: IAutoMovieConstructionSplitCompose.IDerived | undefined;
    if (node.compose !== undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
      const composed = compose(
        node,
        node.compose,
        host,
        hostStation,
        hostBasis,
        made.value,
      );
      if (!composed.success) return fail(`compose: ${composed.reason}`);
      derived = composed.value;
    }

    // The curved seam, built once from the host so both bands read one curve.
    const [a, b]: [number, number] = derived?.seams[0] ?? [
      node.seam.startPhaseRad,
      node.seam.endPhaseRad,
    ];
    const heading: AutoMovieVector3Tuple | undefined =
      node.profile?.heading ?? derived?.headings[0];
    let seam: IConstructionSplitRealizeSeam | undefined;
    if (node.profile !== undefined || derived !== undefined) {
      const S: number = AutoMovieEngineConstructionViews.SCALE;
      const made: ReturnType<
        typeof AutoMovieEngineConstructionSplitSeam.create
      > = AutoMovieEngineConstructionSplitSeam.create({
        host,
        station: hostStation,
        into: hostInto,
        seam: { startPhaseRad: a, endPhaseRad: b },
        normal,
        // A composed end's seam is its children's valley (`IAutoMovieConstructionSplitCompose.IDerived.valleys`), already in mm.
        knots:
          derived !== undefined
            ? derived.valleys[0]!.map(profileKnotFromValley)
            : (node.profile?.knots ?? []).map(
                ({
                  alongM,
                  depthM,
                }: IAutoMovieConstructionSplit.IProfileKnot): IAutoMovieConstructionSplitSeam.IProfileKnotMm => ({
                  alongMm: alongM * S,
                  depthMm: depthM * S,
                }),
              ),
        ...(heading === undefined ? {} : { heading }),
      });
      if (!made.success) return fail(`seam: ${made.reason}`);
      seam = { curve: made.value, corner: node.profile?.corner ?? 0 };
    }
    let exactSeam: IAutoMovieConstructionSplitSeam.ISeam | undefined =
      seam?.curve;
    if (cut !== undefined && exactSeam === undefined) {
      const straight: IAutoMovieResult<IAutoMovieConstructionSplitSeam.ISeam> =
        AutoMovieEngineConstructionSplitSeam.straight({
          host,
          station: hostStation,
          seam: { startPhaseRad: a, endPhaseRad: b },
          normal,
        });
      if (!straight.success) return fail(`seam: ${straight.reason}`);
      exactSeam = straight.value;
    }

    // The children, once the host's end and seam are admitted (a refused
    // seam lofts neither child).
    if (admitted === undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
    }

    // Each child's face and rail, then its band.
    const children: IConstructionSplitRealizeChildrenItem[] = [];
    for (let i: number = 0; i < 2; ++i) {
      const child: IAutoMovieConstructionSplit.IChild = node.children[i]!;
      const { index, surface, into, kind }: IFace = admitted[i]!;
      const read = railOf(child, admitted[i]!, derived?.cuts[i], hostBasis, n);
      if (!read.success) return fail(read.reason);
      const rail: IRail = read.value;
      const bandResult = AutoMovieEngineConstructionSplitBand.create({
        name: child.band,
        host: { surface: host, station: hostStation, into: hostInto },
        arc: i === 0 ? [a, b] : [b, a + turn],
        normal,
        child: {
          surface,
          station: rail.station,
          into,
          ...(rail.cut === undefined ? {} : { along: rail.at }),
        },
        count: n,
        crease: child.crease,
        ...(child.correspondence === undefined
          ? {}
          : { correspondence: child.correspondence }),
        ...(seam === undefined ? {} : { seam }),
      });
      if (!bandResult.success)
        return fail(`band ${child.band}: ${bandResult.reason}`);
      const band = bandResult.value;
      // A composed end's band reads its loop from its owners between columns too: the host's ring on the arc, the shared seam on the chord.
      const edgeResult: ReturnType<typeof AutoMovieEngineConstructionSplitEdge.carried> | undefined =
        rail.cut === undefined && cut === undefined
          ? undefined
          : AutoMovieEngineConstructionSplitEdge.carried(
              band.surface,
              band.length,
              surface,
              railJet(rail),
              band.childPhases,
              (derived === undefined && cut === undefined) ||
                exactSeam === undefined
                ? undefined
                : chordLoop(
                    host,
                    hostStation,
                    i === 0 ? [a, b] : [b, a + turn],
                    exactSeam,
                  ),
            );
      // Without a rail or host cut there is no exact edge to refuse.
      if (edgeResult !== undefined && !edgeResult.success)
        return fail(`band ${child.band}: ${edgeResult.reason}`);
      const edge: IAutoMovieConstructionBandEdge | undefined =
        edgeResult === undefined ? undefined : edgeResult.value;
      children.push({
        index,
        surface,
        rail,
        kind,
        band,
        face: edge?.surface ?? band.surface,
        edge,
      });
    }

    // Shared vertices: each arc's ring points before its end corner, the
    // chord's inner points on band 0, each child's rail points.
    const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
    const hostOwner: number = AutoMovieEngineSolidMesh.owner(mesh, nativeHost);
    const ring: number[][] = children.map(
      (c: (typeof children)[number]): number[] =>
        c.band.hostPhases.slice(0, m).map((phi: number): number => {
          const station: number = hostAt(phi);
          return AutoMovieEngineSolidMesh.vertex(
            mesh,
            nativeHost.jet(station, phi).p,
            hostOwner,
            station,
            phi,
          );
        }),
    );
    const zero: (typeof children)[number] = children[0]!;
    const chordFace: IAutoMovieSolidSurface =
      cut === undefined ? zero.band.surface : zero.face;
    const zeroOwner: number = AutoMovieEngineSolidMesh.owner(mesh, chordFace);
    const chord: Map<number, number> = new Map();
    for (let k: number = m + 1; k < n; ++k)
      chord.set(
        k,
        AutoMovieEngineSolidMesh.vertex(
          mesh,
          chordFace.jet(0, clock(k)).p,
          zeroOwner,
          0,
          clock(k),
        ),
      );

    // Each band's loop: its arc (its end corner is the other arc's start),
    // then the chord (band 1 reads band 0's chord point `3 n/2 - k`).
    const loops: number[][] = children.map(
      (_: (typeof children)[number], i: number): number[] =>
        Array.from({ length: n }, (__: unknown, k: number): number =>
          k < m
            ? ring[i]![k]!
            : k === m
              ? ring[1 - i]![0]!
              : chord.get(i === 0 ? k : 3 * m - k)!,
        ),
    );
    const rails: number[][] = children.map(
      (c: (typeof children)[number]): number[] => {
        const owner: number = AutoMovieEngineSolidMesh.owner(mesh, c.surface);
        return c.band.childPhases.map((psi: number): number =>
          AutoMovieEngineSolidMesh.vertex(
            mesh,
            c.surface.jet(c.rail.at(psi), psi).p,
            owner,
            c.rail.at(psi),
            psi,
          ),
        );
      },
    );

    // The band faces.
    const faces: number[] = children.map(
      (c: (typeof children)[number]): number =>
        body.faces.push({
          surface: c.face,
          stations: Array.from(
            { length: node.rows + 1 },
            (_: unknown, i: number): number =>
              cut !== undefined && i === node.rows
                ? c.band.length
                : (c.band.length * i) / node.rows,
          ),
          phases: Array.from({ length: n }, (_: unknown, k: number): number =>
            clock(k),
          ),
          cycles: [],
        }) - 1,
    );

    // The host's end cycle: arc 0 then arc 1, increasing host phase.
    const hostPhase: number[] = [
      ...children[0]!.band.hostPhases.slice(0, m),
      ...children[1]!.band.hostPhases.slice(0, m),
    ];
    const hostVertices: number[] = [...ring[0]!, ...ring[1]!];
    const parentCycle: IAutoMovieSolidCycle.ICycle = {
      kind: hostKind,
      vertices: hostVertices,
      chart: hostPhase.map((phi: number): [number, number] => [
        hostAt(phi),
        phi,
      ]),
      neighbours: hostVertices.map(
        (_: number, h: number): IAutoMovieSolidCycle.INeighbour => {
          const i: number = h < m ? 0 : 1;
          const k: number = h - i * m;
          return {
            face: faces[i]!,
            from: [0, clock(k)],
            to: [0, clock(k + 1)],
          };
        },
      ),
    };
    hostFace.cycles.push(
      cut === undefined ? parentCycle : AutoMovieConstructionSplitHost.parentCycle(parentCycle, cut),
    );

    children.forEach((c: (typeof children)[number], i: number): void => {
      const other: number = 1 - i;
      const loop: number[] = loops[i]!;
      const start: IAutoMovieSolidCycle.ICycle = {
        kind: "start",
        vertices: loop,
        chart: loop.map((_: number, k: number): [number, number] => [
          0,
          clock(k),
        ]),
        neighbours: loop.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
            if (k < m)
              return {
                face: hostIndex,
                from: [hostAt(c.band.hostPhases[k]!), c.band.hostPhases[k]!],
                to: [
                  hostAt(c.band.hostPhases[k + 1]!),
                  c.band.hostPhases[k + 1]!,
                ],
              };
            // On the chord: the other band's same point, `3 n/2 - k`, and its next one back.
            const across: number = clock(3 * m - k);
            return {
              face: faces[other]!,
              from: [0, across],
              to: [0, across - turn / n],
            };
          },
        ),
      };
      body.faces[faces[i]!]!.cycles.push(
        cut === undefined ? start : AutoMovieConstructionSplitHost.bandCycle(start, hostIndex, cut),
        bandRailCycle(c, rails[i]!, n, clock, turn),
      );

      publishChildRail(
        body,
        state,
        node.children[i]!.band,
        faces[i]!,
        c,
        rails[i]!,
        n,
        clock,
        turn,
      );
    });
  } catch (error: unknown) {
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
    if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
    report(node.name, "split", error.message);
  }
}

function profileKnotFromValley([alongMm, depthMm]: readonly [
  number,
  number,
]): IAutoMovieConstructionSplitSeam.IProfileKnotMm {
  return { alongMm, depthMm };
}

/*
 * Realize a split into more than two (`IAutoMovieConstructionSplit.outer`): the
 * host's open end divided by its nested seams into the children's loops, each
 * spanned to its child's rail by a band (`AutoMovieEngineConstructionSplitBand.fan`),
 * every arc's ring points, every seam's inner points and every rail shared
 * vertex for vertex between the faces that bound them.
 *
 * Each band gives a quarter of its columns to each seam it takes and the rest
 * to its arcs, so the two bands beside a seam read it at the same shares. A
 * broken premise restores the checkpoint and records one diagnostic under the
 * split's name, as a two-way split does.
 *
 * Every fork is one ring vertex, every seam point one vertex read by both its
 * bands, and every cycle names the face across each edge, so no vertex is
 * welded by distance and no child is kept without its siblings. Admission,
 * seams, children and bands come first, then one mutation block of vertices and
 * cycles, linear in children times columns. The body retains the ring, seam and
 * rail vertices, one face per band and its cycles; the checkpoint is released
 * when the node settles.
 */
function fan(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (node: string, contract: string, detail: string) => void,
): void {
  walk(node.host);
  const hostIndex: number | undefined = state.faces.get(node.hostFace);
  const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
    node.hostFace,
  );
  if (hostIndex === undefined || hostChain === undefined)
    return report(
      node.name,
      "host face",
      `the host face ${node.hostFace} was not realized`,
    );
  const hostKind: "start" | "end" = node.hostEnd === "bottom" ? "start" : "end";
  if (
    node.hostCut === undefined &&
    AutoMovieEngineLoftChain.closed(hostChain, node.hostEnd)
  )
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end closes in a pole`,
    );
  if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end is already cut away or shared`,
    );
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    AutoMovieEngineConstructionState.snap(body, state);
  function fail(detail: string): void {
    report(node.name, "split", detail);
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
  }
  try {
    const n: number = node.count;
    const q: number = n / 4;
    const turn: number = 2 * Math.PI;
    const step: number = turn / n;
    function clock(k: number): number {
      return k * step;
    }
    const hostFace: IAutoMovieSolidBody.IFace = body.faces[hostIndex]!;
    const nativeHost: IAutoMovieSolidSurface = hostFace.surface;
    const hostInto: 1 | -1 = node.hostEnd === "bottom" ? -1 : 1;
    const layer: IAutoMovieLoftChain.ILayer =
      hostChain.layers[
        node.hostEnd === "bottom" ? 0 : hostChain.layers.length - 1
      ]!;
    const frame: IAutoMovieLoftSectionFrame =
      layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y);
    const endNormal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(frame.v, frame.u),
        hostInto,
      ),
    );
    const hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null =
      AutoMovieEngineConstructionSplitCompose.basis(frame, hostInto);
    const cutResult: IAutoMovieResult<AutoMovieConstructionSplitHost.IBoundary> | undefined =
      node.hostCut === undefined
        ? undefined
        : AutoMovieConstructionSplitHost.create(
            node.hostCut,
            hostFace,
            hostChain,
            hostBasis,
            hostInto,
            n,
          );
    if (cutResult !== undefined && !cutResult.success)
      return fail(`host cut: ${cutResult.reason}`);
    const cut: AutoMovieConstructionSplitHost.IBoundary | undefined = cutResult?.value;
    const normal: AutoMovieVector3Tuple | null = cut?.normal ?? endNormal;
    if (normal === null) return fail("the host's end section has no plane");
    const host: IAutoMovieSolidSurface = cut?.surface ?? nativeHost;
    const hostStation: number =
      cut === undefined
        ? AutoMovieEngineLoftChain.station(hostChain, node.hostEnd)
        : 0;
    const hostAt: (phi: number) => number =
      cut?.at ?? ((): number => hostStation);

    // A composed end: the children are lofted first, and every seam's forks and plane and every rail follow from their skins.
    let admitted: IFace[] | undefined;
    let derived: IAutoMovieConstructionSplitCompose.IDerived | undefined;
    if (node.compose !== undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
      const composed = compose(
        node,
        node.compose,
        host,
        hostStation,
        hostBasis,
        made.value,
      );
      if (!composed.success) return fail(`compose: ${composed.reason}`);
      derived = composed.value;
    }

    // The seams, innermost first, each built once so both its bands read one curve.
    const seams: IAutoMovieConstructionSplit.ISeam[] = [
      {
        seam: node.seam,
        ...(node.profile === undefined ? {} : { profile: node.profile }),
      },
      ...(node.outer ?? []),
    ].map(
      (
        s: IAutoMovieConstructionSplit.ISeam,
        j: number,
      ): IAutoMovieConstructionSplit.ISeam =>
        derived === undefined
          ? s
          : {
              ...s,
              seam: {
                startPhaseRad: derived.seams[j]![0],
                endPhaseRad: derived.seams[j]![1],
              },
            },
    );
    const S: number = seams.length;
    const curves: IAutoMovieConstructionSplitSeam.ISeam[] = [];
    for (const [j, s] of seams.entries()) {
      const heading: AutoMovieVector3Tuple | undefined =
        s.profile?.heading ?? derived?.headings[j];
      // A composed end's seam is its children's valley (`IAutoMovieConstructionSplitCompose.IDerived.valleys`), already in mm.
      const made: ReturnType<
        typeof AutoMovieEngineConstructionSplitSeam.create
      > =
        derived !== undefined
          ? AutoMovieEngineConstructionSplitSeam.create({
              host,
              station: hostStation,
              into: hostInto,
              seam: s.seam,
              normal,
              knots: derived.valleys[j]!.map(profileKnotFromValley),
              ...(heading === undefined ? {} : { heading }),
            })
          : s.profile === undefined
            ? AutoMovieEngineConstructionSplitSeam.straight({
                host,
                station: hostStation,
                seam: s.seam,
                normal,
                ...(heading === undefined ? {} : { heading }),
              })
            : AutoMovieEngineConstructionSplitSeam.create({
                host,
                station: hostStation,
                into: hostInto,
                seam: s.seam,
                normal,
                knots: s.profile.knots.map(
                  ({
                    alongM,
                    depthM,
                  }: IAutoMovieConstructionSplit.IProfileKnot): IAutoMovieConstructionSplitSeam.IProfileKnotMm => ({
                    alongMm: alongM * AutoMovieEngineConstructionViews.SCALE,
                    depthMm: depthM * AutoMovieEngineConstructionViews.SCALE,
                  }),
                ),
                ...(heading === undefined ? {} : { heading }),
              });
      if (!made.success) return fail(`seam ${j}: ${made.reason}`);
      curves.push(made.value);
    }
    const corner: number =
      seams.find(
        (s: IAutoMovieConstructionSplit.ISeam): boolean =>
          s.profile !== undefined,
      )?.profile?.corner ?? 0;
    const reach: number | undefined = seams.find(
      (s: IAutoMovieConstructionSplit.ISeam): boolean =>
        s.profile !== undefined,
    )?.profile?.reach;
    const square: boolean =
      seams.find(
        (s: IAutoMovieConstructionSplit.ISeam): boolean =>
          s.profile !== undefined,
      )?.profile?.square === true;
    function a(j: number): number {
      return seams[j]!.seam.startPhaseRad;
    }
    function b(j: number): number {
      return seams[j]!.seam.endPhaseRad;
    }

    // Each child's loop: arcs in increasing host phase, seams between them (`IAutoMovieConstructionSplit.outer`). An arc names the fork it
    // starts at, `a` or `b` and its seam.
    type Arc = {
      kind: "arc";
      from: number;
      to: number;
      columns: number;
      fork: string;
    };
    type Seam = {
      kind: "seam";
      index: number;
      forward: boolean;
      columns: number;
    };
    const plan: (Arc | Seam)[][] = Array.from(
      { length: S + 1 },
      (_: unknown, c: number): (Arc | Seam)[] =>
        c === 0
          ? [
              { kind: "arc", from: a(0), to: b(0), columns: 3 * q, fork: "a0" },
              { kind: "seam", index: 0, forward: false, columns: q },
            ]
          : c === S
            ? [
                {
                  kind: "arc",
                  from: b(S - 1),
                  to: a(S - 1) + turn,
                  columns: 3 * q,
                  fork: "b" + (S - 1),
                },
                { kind: "seam", index: S - 1, forward: true, columns: q },
              ]
            : [
                {
                  kind: "arc",
                  from: a(c),
                  to: a(c - 1),
                  columns: q,
                  fork: "a" + c,
                },
                { kind: "seam", index: c - 1, forward: true, columns: q },
                {
                  kind: "arc",
                  from: b(c - 1),
                  to: b(c),
                  columns: q,
                  fork: "b" + (c - 1),
                },
                { kind: "seam", index: c, forward: false, columns: q },
              ],
    );

    // The children, once the host's end and seams are admitted.
    if (admitted === undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
    }
    const children: IFanChildrenItem[] = [];
    for (const [c, child] of node.children.entries()) {
      const { index, surface, into, kind }: IFace = admitted[c]!;
      const read = railOf(child, admitted[c]!, derived?.cuts[c], hostBasis, n);
      if (!read.success) return fail(read.reason);
      const rail: IRail = read.value;
      const bandResult = AutoMovieEngineConstructionSplitBand.fan(
        {
          name: child.band,
          host: { surface: host, station: hostStation, into: hostInto },
          child: {
            surface,
            station: rail.station,
            into,
            ...(rail.cut === undefined ? {} : { along: rail.at }),
          },
          stretches: plan[c]!.map(
            (s: Arc | Seam): IAutoMovieConstructionSplitBand.IStretch =>
              s.kind === "arc"
                ? { kind: "arc", from: s.from, to: s.to, columns: s.columns }
                : {
                    kind: "seam",
                    curve: curves[s.index]!,
                    forward: s.forward,
                    columns: s.columns,
                  },
          ),
          corner,
          ...(reach === undefined ? {} : { reach }),
          ...(square ? { square } : {}),
          ...(child.crease === undefined ? {} : { crease: child.crease }),
          ...(child.correspondence === undefined
            ? {}
            : { correspondence: child.correspondence }),
        },
        n,
      );
      if (!bandResult.success)
        return fail(`band ${child.band}: ${bandResult.reason}`);
      const band = bandResult.value;
      // A composed end's band reads its loop from its owners between columns too: the host's ring on an arc, the shared seam on a seam.
      const edgeResult: ReturnType<typeof AutoMovieEngineConstructionSplitEdge.carried> | undefined =
        rail.cut === undefined && cut === undefined
          ? undefined
          : AutoMovieEngineConstructionSplitEdge.carried(
              band.surface,
              band.length,
              surface,
              railJet(rail),
              band.childPhases,
              derived === undefined && cut === undefined
                ? undefined
                : fanLoop(
                    host,
                    hostStation,
                    plan[c]!.map(
                      (
                        s: Arc | Seam,
                      ): IAutoMovieConstructionSplitBand.IStretch =>
                        s.kind === "arc"
                          ? {
                              kind: "arc",
                              from: s.from,
                              to: s.to,
                              columns: s.columns,
                            }
                          : {
                              kind: "seam",
                              curve: curves[s.index]!,
                              forward: s.forward,
                              columns: s.columns,
                            },
                    ),
                    n,
                  ),
            );
      // Without a rail or host cut there is no exact edge to refuse.
      if (edgeResult !== undefined && !edgeResult.success)
        return fail(`band ${child.band}: ${edgeResult.reason}`);
      const edge: IAutoMovieConstructionBandEdge | undefined =
        edgeResult === undefined ? undefined : edgeResult.value;
      children.push({
        index,
        surface,
        rail,
        kind,
        band,
        face: edge?.surface ?? band.surface,
        edge,
      });
    }

    interface IColumnItem {
      stretch: Arc | Seam;
      j: number;
      previous: Arc | Seam;
    }

    // Each band's column: its stretch and the index in it.
    const columns: IColumnItem[][] = plan.map(
      (
        stretches: (Arc | Seam)[],
      ): { stretch: Arc | Seam; j: number; previous: Arc | Seam }[] =>
        stretches.flatMap(
          (
            stretch: Arc | Seam,
            i: number,
          ): { stretch: Arc | Seam; j: number; previous: Arc | Seam }[] =>
            Array.from(
              { length: stretch.columns },
              (
                _: unknown,
                j: number,
              ): { stretch: Arc | Seam; j: number; previous: Arc | Seam } => ({
                stretch,
                j,
                previous:
                  stretches[(i - 1 + stretches.length) % stretches.length]!,
              }),
            ),
        ),
    );
    // Where a seam's share index `i` (from its fork `a`, 0..q) stands in a band: its column, or past its last column the next stretch's first.
    function shareColumn(c: number, seam: number, i: number): number | null {
      let k: number = 0;
      for (const stretch of plan[c]!) {
        if (stretch.kind === "seam" && stretch.index === seam) {
          const j: number = stretch.forward ? i : q - i;
          return k + j;
        }
        k += stretch.columns;
      }
      return null;
    }
    function beside(seam: number): [number, number] {
      return [seam, seam + 1];
    }

    // Shared vertices: ring points by arc and column (a fork is its arc's first), seam points by seam and share, rails per child.
    const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
    const hostOwner: number = AutoMovieEngineSolidMesh.owner(mesh, nativeHost);
    const ring: Map<string, number> = new Map();
    function ringVertex(fork: string, j: number, phi: number): number {
      const key: string = fork + ":" + j;
      let v: number | undefined = ring.get(key);
      if (v === undefined) {
        const station: number = hostAt(phi);
        ring.set(
          key,
          (v = AutoMovieEngineSolidMesh.vertex(
            mesh,
            nativeHost.jet(station, phi).p,
            hostOwner,
            station,
            phi,
          )),
        );
      }
      return v;
    }
    // The fork an arc ends at is the first column of the arc that starts there.
    const arcs: Arc[] = plan.flatMap((stretches: (Arc | Seam)[]): Arc[] =>
      stretches.flatMap((s: Arc | Seam): Arc[] =>
        s.kind === "arc" ? [s] : [],
      ),
    );
    function forkOf(phi: number): string {
      const at: Arc | undefined = arcs.find(
        (x: Arc): boolean =>
          Math.abs(
            ((((x.from - phi) % turn) + turn + Math.PI) % turn) - Math.PI,
          ) < 1e-12,
      );
      if (at === undefined) throw new Error("a fork that starts no arc");
      return at.fork;
    }
    const seamPoints: Map<string, number> = new Map();
    const loops: number[][] = children.map(
      (child: (typeof children)[number], c: number): number[] =>
        columns[c]!.map(
          (
            {
              stretch,
              j,
              previous,
            }: { stretch: Arc | Seam; j: number; previous: Arc | Seam },
            k: number,
          ): number => {
            if (stretch.kind === "arc")
              return ringVertex(stretch.fork, j, child.band.phases[k]!);
            if (j === 0 && previous.kind === "arc")
              return ringVertex(forkOf(previous.to), 0, previous.to);
            const i: number = stretch.forward ? j : q - j;
            const key: string = stretch.index + ":" + i;
            let v: number | undefined = seamPoints.get(key);
            if (v === undefined) {
              const face: IAutoMovieSolidSurface =
                cut === undefined ? child.band.surface : child.face;
              seamPoints.set(
                key,
                (v = AutoMovieEngineSolidMesh.vertex(
                  mesh,
                  face.jet(0, clock(k)).p,
                  AutoMovieEngineSolidMesh.owner(mesh, face),
                  0,
                  clock(k),
                )),
              );
            }
            return v;
          },
        ),
    );
    const rails: number[][] = children.map(
      (child: (typeof children)[number]): number[] => {
        const owner: number = AutoMovieEngineSolidMesh.owner(
          mesh,
          child.surface,
        );
        return child.band.childPhases.map((psi: number): number =>
          AutoMovieEngineSolidMesh.vertex(
            mesh,
            child.surface.jet(child.rail.at(psi), psi).p,
            owner,
            child.rail.at(psi),
            psi,
          ),
        );
      },
    );

    // The band faces.
    const faces: number[] = children.map(
      (child: (typeof children)[number]): number =>
        body.faces.push({
          surface: child.face,
          stations: graded(child.band.length, node.rows, child.band.loop),
          phases: Array.from({ length: n }, (_: unknown, k: number): number =>
            clock(k),
          ),
          cycles: [],
        }) - 1,
    );

    // The host's end cycle: every arc's columns in increasing host phase.
    const ordered: IFanOrderedItem[] = children
      .flatMap(
        (_: (typeof children)[number], c: number): { c: number; k: number }[] =>
          columns[c]!.flatMap(
            (
              col: { stretch: Arc | Seam },
              k: number,
            ): { c: number; k: number }[] =>
              col.stretch.kind === "arc" ? [{ c, k }] : [],
          ),
      )
      .sort(
        (x: { c: number; k: number }, y: { c: number; k: number }): number =>
          children[x.c]!.band.phases[x.k]! - children[y.c]!.band.phases[y.k]!,
      );
    const parentCycle: IAutoMovieSolidCycle.ICycle = {
      kind: hostKind,
      vertices: ordered.map(
        ({ c, k }: { c: number; k: number }): number => loops[c]![k]!,
      ),
      chart: ordered.map(
        ({ c, k }: { c: number; k: number }): [number, number] => [
          hostAt(children[c]!.band.phases[k]!),
          children[c]!.band.phases[k]!,
        ],
      ),
      neighbours: ordered.map(
        ({
          c,
          k,
        }: {
          c: number;
          k: number;
        }): IAutoMovieSolidCycle.INeighbour => ({
          face: faces[c]!,
          from: [0, clock(k)],
          to: [0, clock(k + 1)],
        }),
      ),
    };
    hostFace.cycles.push(
      cut === undefined ? parentCycle : AutoMovieConstructionSplitHost.parentCycle(parentCycle, cut),
    );

    children.forEach((child: (typeof children)[number], c: number): void => {
      const loop: number[] = loops[c]!;
      const start: IAutoMovieSolidCycle.ICycle = {
        kind: "start",
        vertices: loop,
        chart: loop.map((_: number, k: number): [number, number] => [
          0,
          clock(k),
        ]),
        neighbours: loop.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
            const { stretch } = columns[c]![k]!;
            if (stretch.kind === "arc")
              return {
                face: hostIndex,
                from: [hostAt(child.band.phases[k]!), child.band.phases[k]!],
                to: [
                  hostAt(child.band.phases[k + 1]!),
                  child.band.phases[k + 1]!,
                ],
              };
            // On a seam: the same two points in the other band beside it.
            const j: number = columns[c]![k]!.j;
            const i1: number = stretch.forward ? j : q - j;
            const i2: number = stretch.forward ? j + 1 : q - j - 1;
            const [left, right]: [number, number] = beside(stretch.index);
            const other: number = c === left ? right : left;
            const otherStretch: Seam = plan[other]!.flatMap(
              (s: Arc | Seam): Seam[] =>
                s.kind === "seam" && s.index === stretch.index ? [s] : [],
            )[0]!;
            const from: number = clock(shareColumn(other, stretch.index, i1)!);
            return {
              face: faces[other]!,
              from: [0, from],
              to: [0, from + (otherStretch.forward ? i2 - i1 : i1 - i2) * step],
            };
          },
        ),
      };
      body.faces[faces[c]!]!.cycles.push(
        cut === undefined ? start : AutoMovieConstructionSplitHost.bandCycle(start, hostIndex, cut),
        bandRailCycle(child, rails[c]!, n, clock, turn),
      );

      publishChildRail(
        body,
        state,
        node.children[c]!.band,
        faces[c]!,
        child,
        rails[c]!,
        n,
        clock,
        turn,
      );
    });

    // Each seam's forks, the ring vertices its two arcs start at, are faired once the skin is drawn over a disc the declared share of the
    // seam's chord across (`IAutoMovieConstructionSplit.IProfile.fair`).
    seams.forEach((s: IAutoMovieConstructionSplit.ISeam, j: number): void => {
      const fair: number | [number, number] | undefined = s.profile?.fair;
      if (fair === undefined) return;
      const chord: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.sub(curves[j]!.ends[1], curves[j]!.ends[0]),
      );
      const shares: [number, number] =
        typeof fair === "number" ? [fair, fair] : fair;
      (state.fairs ??= []).push(
        { vertices: [ring.get("a" + j + ":0")!], radius: shares[0] * chord },
        { vertices: [ring.get("b" + j + ":0")!], radius: shares[1] * chord },
      );
    });
  } catch (error: unknown) {
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
    if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
    report(node.name, "split", error.message);
  }
}

/*
 * The grid stations of a band of a split into more than two: from the loop,
 * rows as tall as the loop's columns are apart on average, each half again as
 * tall as the one before until it reaches the declared `length / rows`, then
 * that, scaled to end at the child's rail. At a fork the loop turns a quarter
 * turn between the host's ring and the seam, and the band's columns fan through
 * that turn within a distance of the loop the size of their own spacing; rows
 * `length / rows` apart, up to 2 mm against columns 0.2 to 1 mm apart, drew the
 * band's first triangles across the fan, folded back between the host and the
 * seam (a quarter of a hand's finger forks stood as spikes).
 */
function graded(length: number, rows: number, loop: readonly AutoMovieVector3Tuple[]): number[] {
  let perimeter: number = 0;
  loop.forEach((p: AutoMovieVector3Tuple, k: number): void => {
    perimeter += AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(loop[(k + 1) % loop.length]!, p),
    );
  });
  const coarse: number = length / rows;
  const stations: number[] = [0];
  for (
    let h: number = Math.min(coarse, perimeter / loop.length);
    stations.at(-1)! < length - 1e-9;
    h = Math.min(coarse, 1.5 * h)
  )
    stations.push(stations.at(-1)! + h);
  // The last station is the band's length itself, never its scaled image: `s * (length / s)` may round past the length, outside the
  // band's own domain, and its face's grid was then refused ("unavailable source physical2"), as f1's -Z little finger's band was.
  const scale: number = length / stations.at(-1)!;
  return stations.map((s: number, k: number): number =>
    k === stations.length - 1 ? length : s * scale,
  );
}
/*
 * One child's face as the split admits it: realized after the checkpoint, its
 * facing side uncut.
 */
interface IFace {
  /*
   * The face's index in the body.
   */
  index: number;

  /*
   * The face's chain.
   */
  chain: IAutoMovieLoftChain;

  /*
   * The face's surface.
   */
  surface: IAutoMovieSolidSurface;

  /*
   * The station's sign into the child's kept side.
   */
  into: 1 | -1;

  /*
   * The cycle kind its rail takes.
   */
  kind: "start" | "end";

  /*
   * The surface's station domain, mm.
   */
  domain: [number, number];

  /*
   * The child as a cut reads it, or null when its facing end section has no
   * frame.
   */
  read: IAutoMovieConstructionSplitCompose.IChild | null;
}

/*
 * A child's rail: its one station, or the curve of its declared or derived cut
 * (`IAutoMovieConstructionSplit.ICut`, `ICompose`).
 */
interface IRail {
  /*
   * The one station, or with a cut the middle of the stations it spans, mm.
   */
  station: number;

  /*
   * The rail's station at a child phase, mm.
   */
  at: (psi: number) => number;

  /*
   * The cut, when the rail is a curve.
   */
  cut?: IAutoMovieConstructionSkinCut.ICut;
}

/*
 * A child's native station and its first two phase derivatives: the cut's, or
 * the one station's with zero derivatives.
 */
function railJet(rail: IRail): IAutoMovieConstructionSkinCut.ICut["at"] {
  return rail.cut?.at ?? ((): [number, number, number] => [rail.station, 0, 0]);
}

/*
 * Walk every child and admit its face: realized after the checkpoint and not
 * already cut on the side that faces the host. Returns the faces in the
 * children's order, or the refusal.
 */
function admit(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  snapshot: IAutoMovieConstructionState.ISnapshot,
  walk: (node: IAutoMovieConstructionNode) => void,
): IAutoMovieResult<IFace[]> {
  for (const child of node.children) walk(child.part);
  const out: IFace[] = [];
  for (const child of node.children) {
    const index: number | undefined = state.faces.get(child.partFace);
    const chain: IAutoMovieLoftChain | undefined = state.chains.get(
      child.partFace,
    );
    if (index === undefined || index < snapshot.faces || chain === undefined)
      return {
        success: false,
        reason: `the child face ${child.partFace} was not realized`,
      };
    const kind: "start" | "end" = child.partEnd === "bottom" ? "start" : "end";
    if (AutoMovieEngineSolidBody.ended(body, index, kind))
      return {
        success: false,
        reason: `the child face ${child.partFace}'s ${child.partEnd} side is already cut away`,
      };
    const surface: IAutoMovieSolidSurface = body.faces[index]!.surface;
    const into: 1 | -1 = child.partEnd === "bottom" ? 1 : -1;
    const domain: [number, number] = surface.domain ?? [
      chain.layers[0]!.y,
      chain.layers[chain.layers.length - 1]!.y,
    ];
    const layer: IAutoMovieLoftChain.ILayer =
      chain.layers[child.partEnd === "bottom" ? 0 : chain.layers.length - 1]!;
    const basis: IAutoMovieConstructionSplitCompose.IBasis | null =
      AutoMovieEngineConstructionSplitCompose.basis(
        layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y),
        into,
      );
    out.push({
      index,
      chain,
      surface,
      into,
      kind,
      domain,
      read:
        basis === null
          ? null
          : {
              name: child.partFace,
              surface,
              into,
              stations: chain.layers
                .map((l: IAutoMovieLoftChain.ILayer): number => l.y)
                .filter(
                  (y: number): boolean => y >= domain[0] && y <= domain[1],
                ),
              rail: child.rail * AutoMovieEngineConstructionViews.SCALE,
              basis,
            },
    });
  }
  return { success: true, value: out };
}

/*
 * A child's rail from its declaration: its own cut, else the composed end's,
 * else its one station; or the refusal.
 */
function railOf(
  child: IAutoMovieConstructionSplit.IChild,
  face: IFace,
  derived: IAutoMovieConstructionSkinCut.ICut | undefined,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  count: number,
): IAutoMovieResult<IRail> {
  const [first, last]: [number, number] = face.domain;
  if (child.cut === undefined && derived === undefined) {
    const station: number =
      AutoMovieEngineLoftChain.station(face.chain, child.partEnd) +
      face.into * child.rail * AutoMovieEngineConstructionViews.SCALE;
    if (station <= first || station >= last)
      return {
        success: false,
        reason: `the child face ${child.partFace}'s rail at station ${station} mm lies outside its domain [${first}, ${last}] mm`,
      };
    return { success: true, value: { station, at: (): number => station } };
  }
  let made: IAutoMovieConstructionSkinCut.ICut | undefined = derived;
  if (child.cut !== undefined) {
    if (hostBasis === null || face.read === null)
      return {
        success: false,
        reason: `the child face ${child.partFace}'s cut has no frame to stand in`,
      };
    const own = AutoMovieEngineConstructionSplitCompose.cut(child.cut, hostBasis, face.read, count);
    if (!own.success) return own;
    made = own.value;
  }
  const rail: IAutoMovieConstructionSkinCut.ICut = made!;
  if (rail.reach[0] <= first || rail.reach[1] >= last)
    return {
      success: false,
      reason: `the child face ${child.partFace}'s rail at stations ${rail.reach[0]} to ${rail.reach[1]} mm leaves its domain [${first}, ${last}] mm`,
    };
  return {
    success: true,
    value: {
      station: (rail.reach[0] + rail.reach[1]) / 2,
      at: (psi: number): number => rail.at(psi)[0],
      cut: rail,
    },
  };
}

/*
 * A composed end's derived members (`AutoMovieEngineConstructionSplitCompose.derive`)
 * from the admitted faces, or the refusal.
 */
function compose(
  node: IAutoMovieConstructionSplit,
  declared: IAutoMovieConstructionSplit.ICompose,
  host: IAutoMovieSolidSurface,
  hostStation: number,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  faces: readonly IFace[],
): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived> {
  if (hostBasis === null)
    return {
      success: false,
      reason: "the host's end section has no frame",
    };
  const children: IAutoMovieConstructionSplitCompose.IChild[] = [];
  for (const [i, face] of faces.entries()) {
    if (face.read === null)
      return {
        success: false,
        reason: `the child face ${node.children[i]!.partFace}'s facing end section has no frame`,
      };
    children.push(face.read);
  }
  return AutoMovieEngineConstructionSplitCompose.derive({
    compose: declared,
    host: { surface: host, station: hostStation, basis: hostBasis },
    children,
    count: node.count,
  });
}

/*
 * The band's end cycle over its own copy of the child-rail vertices: charted
 * at the band's length and the shared clock, each edge neighbouring the child
 * face from one child phase to the next, the last wrapping one turn in the
 * phases' own direction.
 */
function bandRailCycle(
  child: IChildRailPublication,
  vertices: number[],
  n: number,
  clock: (column: number) => number,
  turn: number,
): IAutoMovieSolidCycle.ICycle {
  const { band, rail } = child;
  return {
    kind: "end",
    vertices: vertices.slice(),
    chart: vertices.map((_: number, k: number): [number, number] => [
      band.length,
      clock(k),
    ]),
    neighbours: vertices.map(
      (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
        const next: number =
          k + 1 < n
            ? band.childPhases[k + 1]!
            : band.childPhases[0]! +
              Math.sign(band.childPhases[n - 1]! - band.childPhases[0]!) * turn;
        const phase: number = band.childPhases[k]!;
        return {
          face: child.index,
          from: [rail.at(phase), phase],
          to: [rail.at(next), next],
        };
      },
    ),
    ...ends(child.edge, n, band.length).band,
  };
}

/*
 * Publish the child's rail cycle in increasing child phase, each edge
 * neighbouring the band's end cycle and the last wrapping one turn, then
 * register the band's face, chain and surface. Both split forms call it inside
 * their transaction, so a failed publication is restored with the rest.
 */
function publishChildRail(
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  bandId: string,
  bandFace: number,
  child: IChildRailPublication,
  vertices: number[],
  n: number,
  clock: (column: number) => number,
  turn: number,
): void {
  const { band, rail } = child;
  const rising: boolean = band.childPhases[n - 1]! > band.childPhases[0]!;
  const order: number[] = Array.from(
    { length: n },
    (_: unknown, j: number): number => (rising ? j : n - 1 - j),
  );
  body.faces[child.index]!.cycles.push({
    kind: child.kind,
    vertices: order.map((k: number): number => vertices[k]!),
    chart: order.map((k: number): [number, number] => [
      rail.at(band.childPhases[k]!),
      band.childPhases[k]!,
    ]),
    ...(rail.cut === undefined ? {} : { along: rail.at }),
    ...ends(child.edge, n, band.length).child,
    neighbours: order.map(
      (k: number, j: number): IAutoMovieSolidCycle.INeighbour => {
        const next: number = order[(j + 1) % n]!;
        const wraps: boolean = j + 1 === n;
        return {
          face: bandFace,
          from: [band.length, clock(k)],
          to: [
            band.length,
            clock(next) + (wraps ? (rising ? turn : -turn) : 0),
          ],
        };
      },
    ),
  });
  state.faces.set(bandId, bandFace);
  state.chains.set(bandId, band.chain);
  state.chainList.push(band.chain);
  state.chainSurfaces.push(child.face);
}

/*
 * The child side of one split band, as both split forms hold it. The band
 * fields are the ones shared by the binary and fan bands, whose host phase
 * fields differ.
 */
interface IChildRailPublication {
  index: number;
  kind: "start" | "end";
  rail: IRail;
  band: Pick<
    IAutoMovieConstructionSplitBand.IStrip,
    "childPhases" | "length" | "chain"
  >;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

/*
 * The exact readers of a carried band's child seam
 * (`IAutoMovieSolidCycle.IExact`): the band's end cycle maps a point past its
 * end to the child's rail at its clock's correspondence, and the child's rail
 * cycle maps a point past the rail to the band's end at the clock whose rail
 * point stands at its phase. Without a carried edge both cycles read their
 * chords, as before.
 */
function ends(
  edge: IAutoMovieConstructionBandEdge | undefined,
  count: number,
  length: number,
): IEndsResult {
  if (edge === undefined) return { band: {}, child: {} };
  return {
    band: {
      exact: {
        count,
        across: (_: number, v: number): [number, number] => edge.rail(v),
      },
    },
    child: {
      exact: {
        count,
        across: (_: number, v: number): [number, number] => [
          length,
          edge.clock(v),
        ],
      },
    },
  };
}

/*
 * A point of a band's loop with its first and second derivatives in the band's
 * clock.
 */
type Loop = (clock: number) => Loop.IResult;

/** Named shapes of `Loop`. */
namespace Loop {
  export interface IResult {
    p: AutoMovieVector3Tuple;
    d1: AutoMovieVector3Tuple;
    d2: AutoMovieVector3Tuple;
  }
}

/*
 * The host's end ring at a phase that runs at `rate` radians per radian of
 * clock, as a loop point.
 */
function onRing(
  host: IAutoMovieSolidSurface,
  station: number,
  phase: number,
  rate: number,
): IOnRingResult {
  const j: IAutoMovieSolidSurface.IJet = host.jet(station, phase);
  return {
    p: [j.p[0], j.p[1], j.p[2]],
    d1: AutoMovieEngineSolidVector.scale(j.v, rate),
    d2: AutoMovieEngineSolidVector.scale(j.vv, rate * rate),
  };
}

/*
 * A seam at an arclength share that runs at `rate` shares per radian of clock,
 * as a loop point.
 */
function onSeam(
  curve: IAutoMovieConstructionSplitSeam.ISeam,
  share: number,
  rate: number,
): IOnSeamResult {
  const r: IAutoMovieConstructionSplitSeam.IPoint = curve.at(share);
  const speed: number = rate * curve.length;
  return {
    p: r.point,
    d1: AutoMovieEngineSolidVector.scale(r.tangent, speed),
    d2: AutoMovieEngineSolidVector.scale(r.bend, speed * speed),
  };
}

/*
 * The loop of a band of a split into more than two as one curve of its clock,
 * by the law its columns are placed with
 * (`AutoMovieEngineConstructionSplitBand.fan`): on an arc the host's ring at a phase
 * linear in the clock, on a seam the seam at an arclength share linear in the
 * clock from the fork it is read from. Two bands that read one seam from its
 * two ends read the same points.
 */
function fanLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  stretches: readonly IAutoMovieConstructionSplitBand.IStretch[],
  count: number,
): Loop {
  const turn: number = 2 * Math.PI;
  const step: number = turn / count;
  return (clock: number): { p: AutoMovieVector3Tuple; d1: AutoMovieVector3Tuple; d2: AutoMovieVector3Tuple } => {
    const x: number = (((clock % turn) + turn) % turn) / step;
    let k: number = 0;
    for (const [i, s] of stretches.entries()) {
      if (x < k + s.columns || i === stretches.length - 1) {
        const f: number = (x - k) / s.columns;
        const rate: number = 1 / (s.columns * step);
        return s.kind === "arc"
          ? onRing(
              host,
              station,
              s.from + (s.to - s.from) * f,
              (s.to - s.from) * rate,
            )
          : onSeam(s.curve, s.forward ? f : 1 - f, s.forward ? rate : -rate);
      }
      k += s.columns;
    }
    throw new Error("a band's loop has no stretch");
  };
}

/*
 * The loop of a band of a split in two as one curve of its clock, by the law
 * its columns are placed with (`AutoMovieEngineConstructionSplitBand.create`): over
 * the first half turn the host's arc at a phase linear in the clock, over the
 * second the seam at an arclength share linear in the clock from the arc's end
 * back to its start.
 */
function chordLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  arc: [number, number],
  curve: IAutoMovieConstructionSplitSeam.ISeam,
): Loop {
  const turn: number = 2 * Math.PI;
  const [alpha, beta]: [number, number] = arc;
  function far(phase: number): number {
    return AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(curve.ends[0], host.jet(station, phase).p),
    );
  }
  const reversed: boolean = far(beta) > far(alpha);
  return (clock: number): { p: AutoMovieVector3Tuple; d1: AutoMovieVector3Tuple; d2: AutoMovieVector3Tuple } => {
    const x: number = (((clock % turn) + turn) % turn) / Math.PI;
    if (x <= 1)
      return onRing(
        host,
        station,
        alpha + (beta - alpha) * x,
        (beta - alpha) / Math.PI,
      );
    return onSeam(
      curve,
      reversed ? 2 - x : x - 1,
      (reversed ? -1 : 1) / Math.PI,
    );
  };
}

interface IConstructionSplitRealizeSeam {
  curve: IAutoMovieConstructionSplitSeam.ISeam;
  corner: number;
}

interface IConstructionSplitRealizeChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IBand;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

interface IFanChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IFan;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

interface IFanOrderedItem {
  c: number;
  k: number;
}

interface IEndsResultBand {
  exact?: IAutoMovieSolidCycle.IExact;
}

interface IEndsResultChild {
  exact?: IAutoMovieSolidCycle.IExact;
}

interface IOnRingResult {
  p: AutoMovieVector3Tuple;
  d1: AutoMovieVector3Tuple;
  d2: AutoMovieVector3Tuple;
}

interface IOnSeamResult {
  p: AutoMovieVector3Tuple;
  d1: AutoMovieVector3Tuple;
  d2: AutoMovieVector3Tuple;
}

interface IEndsResult {
  band: IEndsResultBand;
  child: IEndsResultChild;
}
