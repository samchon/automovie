import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieResult,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieConstructionSplitSeam,
  IAutoMovieConstructionState,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { AutoMovieEngineConstructionSplitSeam } from "../../geometry/AutoMovieEngineConstructionSplitSeam";
import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftChain } from "../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftFrame } from "../../geometry/AutoMovieEngineLoftFrame";
import { AutoMovieEngineSolidBody } from "../../geometry/AutoMovieEngineSolidBody";
import { AutoMovieEngineSolidMeshWrite } from "../../geometry/AutoMovieEngineSolidMeshWrite";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";
import type { IConstructionSplitBoundary } from "../solid-construction/IConstructionSplitBoundary";
import { createConstructionSplitBoundary } from "../solid-construction/createConstructionSplitBoundary";
import { prepareSplitForkSkin } from "../solid-construction/prepareSplitForkSkin";
import { readSplitBandCycle } from "../solid-construction/readSplitBandCycle";
import { readSplitParentCycle } from "../solid-construction/readSplitParentCycle";
import { restoreConstructionState } from "../solid-construction/restoreConstructionState";
import { roundSplitBandForks } from "../solid-construction/roundSplitBandForks";
import { snapConstructionState } from "../solid-construction/snapConstructionState";
import type { IConstructionSplitRealizeChildrenItem } from "./IConstructionSplitRealizeChildrenItem";
import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import type { IConstructionSplitRealizeSeam } from "./IConstructionSplitRealizeSeam";
import { bandRailCycle } from "./bandRailCycle";
import { basisConstructionSplitCompose } from "./basisConstructionSplitCompose";
import { carriedConstructionSplitEdge } from "./carriedConstructionSplitEdge";
import { constructionSplitRealizeAdmit } from "./constructionSplitRealizeAdmit";
import { constructionSplitRealizeChordLoop } from "./constructionSplitRealizeChordLoop";
import { constructionSplitRealizeCompose } from "./constructionSplitRealizeCompose";
import { constructionSplitRealizeFan } from "./constructionSplitRealizeFan";
import { constructionSplitRealizeRailJet } from "./constructionSplitRealizeRailJet";
import { constructionSplitRealizeRailOf } from "./constructionSplitRealizeRailOf";
import { createConstructionSplitBand } from "./createConstructionSplitBand";
import { createConstructionSplitSeam } from "./createConstructionSplitSeam";
import { profileKnotFromValley } from "./profileKnotFromValley";
import { publishChildRail } from "./publishChildRail";
import { straightConstructionSplitSeam } from "./straightConstructionSplitSeam";

export function constructionSplitRealize(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (node: string, contract: string, detail: string) => void,
): void {
  if ((node.outer ?? []).length > 0)
    return constructionSplitRealizeFan(node, body, state, walk, report);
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
    snapConstructionState(body, state);

  /*
   * Keep the diagnostic while discarding every post-checkpoint effect.
   */
  function fail(detail: string): void {
    report(node.name, "split", detail);
    restoreConstructionState(body, state, snapshot);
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
      basisConstructionSplitCompose(frame, hostInto);
    const cutResult: IAutoMovieResult<IConstructionSplitBoundary, IAutoMovieGeometryError, null> | undefined =
      node.hostCut === undefined
        ? undefined
        : createConstructionSplitBoundary(
            node.hostCut,
            hostFace,
            hostChain,
            hostBasis,
            hostInto,
            n,
          );
    if (cutResult !== undefined && !cutResult.success)
      return fail(`host cut: ${readGeometryFailureReason(cutResult)}`);
    const cut: IConstructionSplitBoundary | undefined = cutResult?.value;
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
    let admitted: IConstructionSplitRealizeFace[] | undefined;
    let derived: IAutoMovieConstructionSplitCompose.IDerived | undefined;
    if (node.compose !== undefined) {
      const made = constructionSplitRealizeAdmit(
        node,
        body,
        state,
        snapshot,
        walk,
      );
      if (!made.success) return fail(readGeometryFailureReason(made));
      admitted = made.value;
      const composed = constructionSplitRealizeCompose(
        node,
        node.compose,
        host,
        hostStation,
        hostBasis,
        made.value,
      );
      if (!composed.success) return fail(`compose: ${readGeometryFailureReason(composed)}`);
      derived = composed.value;
    }

    // The curved seam, built once from the host so both bands read one curve.
    const [a, b]: [number, number] = derived?.seams[0] ?? [
      node.seam.startPhaseRad,
      node.seam.endPhaseRad,
    ];
    const heading: AutoMovieVector3Tuple | undefined =
      node.profile?.heading ?? derived?.headings[0];
    const matchForks: boolean =
      node.profile !== undefined &&
      node.compose === undefined &&
      node.hostCut !== undefined &&
      !("plane" in node.hostCut);
    let seam: IConstructionSplitRealizeSeam | undefined;
    if (node.profile !== undefined || derived !== undefined) {
      const S: number = CONSTRUCTION_VIEWS_SCALE;
      const made: ReturnType<
        typeof AutoMovieEngineConstructionSplitSeam.create
      > = createConstructionSplitSeam(
        {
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
        },
        matchForks,
      );
      if (!made.success) return fail(`seam: ${readGeometryFailureReason(made)}`);
      seam = { curve: made.value, corner: node.profile?.corner ?? 0 };
    }
    let exactSeam: IAutoMovieConstructionSplitSeam.ISeam | undefined =
      seam?.curve;
    if (cut !== undefined && exactSeam === undefined) {
      const straight: IAutoMovieResult<IAutoMovieConstructionSplitSeam.ISeam, IAutoMovieGeometryError, null> =
        straightConstructionSplitSeam({
          host,
          station: hostStation,
          seam: { startPhaseRad: a, endPhaseRad: b },
          normal,
        });
      if (!straight.success) return fail(`seam: ${readGeometryFailureReason(straight)}`);
      exactSeam = straight.value;
    }

    const forkSkin =
      matchForks && exactSeam !== undefined
        ? prepareSplitForkSkin(
            host,
            hostStation,
            hostInto === 1 ? -1 : 1,
            [a, b],
            exactSeam,
          )
        : undefined;

    // The children, once the host's end and seam are admitted (a refused
    // seam lofts neither child).
    if (admitted === undefined) {
      const made = constructionSplitRealizeAdmit(
        node,
        body,
        state,
        snapshot,
        walk,
      );
      if (!made.success) return fail(readGeometryFailureReason(made));
      admitted = made.value;
    }

    // Each child's face and rail, then its band.
    const children: IConstructionSplitRealizeChildrenItem[] = [];
    for (let i: number = 0; i < 2; ++i) {
      const child: IAutoMovieConstructionSplit.IChild = node.children[i]!;
      const { index, surface, into, kind }: IConstructionSplitRealizeFace = admitted[i]!;
      const read = constructionSplitRealizeRailOf(
        child,
        admitted[i]!,
        derived?.cuts[i],
        hostBasis,
        n,
      );
      if (!read.success) return fail(readGeometryFailureReason(read));
      const rail: IConstructionSplitRealizeRail = read.value;
      const bandResult = createConstructionSplitBand({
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
        return fail(`band ${child.band}: ${readGeometryFailureReason(bandResult)}`);
      const band = bandResult.value;
      // A composed end's band reads its loop from its owners between columns too: the host's ring on the arc, the shared seam on the chord.
      const exactLoop =
        (derived !== undefined || cut !== undefined) && exactSeam !== undefined
          ? constructionSplitRealizeChordLoop(
              host,
              hostStation,
              i === 0 ? [a, b] : [b, a + turn],
              exactSeam,
            )
          : undefined;
      const edgeResult = rail.cut === undefined && cut === undefined
        ? undefined
        : carriedConstructionSplitEdge(
            band.surface,
            band.length,
            surface,
            constructionSplitRealizeRailJet(rail),
            band.childPhases,
            exactLoop?.at,
          );
      // Without a rail or host cut there is no exact edge to refuse.
      if (edgeResult !== undefined && !edgeResult.success)
        return fail(`band ${child.band}: ${readGeometryFailureReason(edgeResult)}`);
      const edge: IAutoMovieConstructionBandEdge | undefined =
        edgeResult === undefined ? undefined : edgeResult.value;
      const rounded: IAutoMovieSolidSurface =
        edge !== undefined && exactLoop !== undefined
          ? roundSplitBandForks(edge.surface, band.length, exactLoop.forks)
          : (edge?.surface ?? band.surface);
      children.push({
        index,
        surface,
        rail,
        kind,
        band,
        face: forkSkin?.carry(rounded, band.length, i === 1) ?? rounded,
        edge,
      });
    }

    // Shared vertices: each arc's ring points before its end corner, the
    // chord's inner points on band 0, each child's rail points.
    const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
    const hostOwner: number = AutoMovieEngineSolidMeshWrite.owner(
      mesh,
      nativeHost,
    );
    const ring: number[][] = children.map(
      (c: (typeof children)[number]): number[] =>
        c.band.hostPhases.slice(0, m).map((phi: number): number => {
          const station: number = hostAt(phi);
          return AutoMovieEngineSolidMeshWrite.vertex(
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
    const zeroOwner: number = AutoMovieEngineSolidMeshWrite.owner(
      mesh,
      chordFace,
    );
    const chord: Map<number, number> = new Map();
    for (let k: number = m + 1; k < n; ++k)
      chord.set(
        k,
        AutoMovieEngineSolidMeshWrite.vertex(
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
        const owner: number = AutoMovieEngineSolidMeshWrite.owner(
          mesh,
          c.surface,
        );
        return c.band.childPhases.map((psi: number): number =>
          AutoMovieEngineSolidMeshWrite.vertex(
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
      cut === undefined ? parentCycle : readSplitParentCycle(parentCycle, cut),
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
        cut === undefined ? start : readSplitBandCycle(start, hostIndex, cut),
        bandRailCycle(c, rails[i]!, n, clock, turn),
      );

      const chain: IAutoMovieLoftChain =
        c.face === c.band.surface
          ? c.band.chain
          : {
              ...c.band.chain,
              solid: { surface: c.face, stations: body.faces[faces[i]!]!.stations },
            };
      publishChildRail(
        body,
        state,
        node.children[i]!.band,
        faces[i]!,
        { ...c, band: { ...c.band, chain } },
        rails[i]!,
        n,
        clock,
        turn,
      );
    });
  } catch (error: unknown) {
    restoreConstructionState(body, state, snapshot);
    if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
    report(node.name, "split", error.message);
  }
}
