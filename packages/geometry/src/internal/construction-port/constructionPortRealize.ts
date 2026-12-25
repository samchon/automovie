import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieConstructionPortLoop,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryConstructionPortBand } from "../../geometry/construction/AutoMovieGeometryConstructionPortBand";
import type { AutoMovieGeometryConstructionPortCurve } from "../../geometry/construction/AutoMovieGeometryConstructionPortCurve";
import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import type {
  IAutoMovieConstructionBandProfile64,
} from "../../geometry/construction/IAutoMovieConstructionBandProfile64";
import type {
  IAutoMovieConstructionPortCurve,
} from "../../geometry/construction/IAutoMovieConstructionPortCurve";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { profiledConstructionSplitBand } from "../construction-split/profiledConstructionSplitBand";
import { stripConstructionSplitBand } from "../construction-split/stripConstructionSplitBand";
import { prepareConstructionWarnings } from "../solid-construction/prepareConstructionWarnings";
import { solidRibbonFromJet } from "../solid-join/solidRibbonFromJet";
import type { IShearConstructionPortHost } from "./IShearConstructionPortHost";
import { carriedConstructionPortBand } from "./carriedConstructionPortBand";
import { collarConstructionPortRings } from "./collarConstructionPortRings";
import { createConstructionPortBand } from "./createConstructionPortBand";
import { shearConstructionPortHost } from "./shearConstructionPortHost";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;
const restoreConstructionState = AutoMovieGeometrySolidConstructionOperations.restoreConstructionState;
const snapConstructionState = AutoMovieGeometrySolidConstructionOperations.snapConstructionState;
const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;
const constantConstructionPortField = AutoMovieGeometryConstructionPortOperations.constantConstructionPortField;
const curveConstructionPortCurve = AutoMovieGeometryConstructionPortOperations.curveConstructionPortCurve;
const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

export function constructionPortRealize(
  node: IAutoMovieConstructionPort,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (
    node: string,
    contract: string,
    detail: string,
    findings?: readonly IAutoMovieGeometryError[],
  ) => void,
  prepared?: IAutoMovieConstructionState.ISnapshot,
): void {
  if (prepared === undefined) walk(node.host);
  const hostIndex: number | undefined = state.faces.get(node.hostFace);
  if (hostIndex === undefined || !state.chains.has(node.hostFace))
    return report(
      node.name,
      "host face",
      `the host face ${node.hostFace} was not realized`,
    );
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    prepared ?? snapConstructionState(body, state);

  /*
   * Keep the diagnostic while discarding every post-checkpoint effect.
   */
  const observe: ReturnType<typeof prepareConstructionWarnings> =
    prepareConstructionWarnings(node.name, "port", report);
  function fail(
    detail: string | IAutoMovieResult.IFailure<unknown, IAutoMovieGeometryError>,
    prefix: string = "",
  ): void {
    if (typeof detail === "string") report(node.name, "port", detail);
    else for (const error of detail.errors)
      report(node.name, "port", prefix + error.reason, [error]);
    restoreConstructionState(body, state, snapshot);
  }
  try {
    if (prepared === undefined) walk(node.part);
    const index: number | undefined = state.faces.get(node.partFace);
    const chain: IAutoMovieLoftChain | undefined = state.chains.get(
      node.partFace,
    );
    if (index === undefined || index < snapshot.faces || chain === undefined)
      return fail(`the part face ${node.partFace} was not realized`);
    const kind: "start" | "end" = node.partEnd === "bottom" ? "start" : "end";
    if (
      body.faces[index]!.cycles.some(
        (c: IAutoMovieSolidCycle.ICycle): boolean => c.kind === kind,
      )
    )
      return fail(
        `the part face ${node.partFace}'s ${node.partEnd} side is already cut away`,
      );
    const part: IAutoMovieSolidSurface = body.faces[index]!.surface;
    const into: 1 | -1 = node.partEnd === "bottom" ? 1 : -1;
    const end: number =
      chain.layers[node.partEnd === "bottom" ? 0 : chain.layers.length - 1]!.y;
    const rail: number = end + into * node.rail * CONSTRUCTION_VIEWS_SCALE;

    // The rail's station at each part phase: one station, or the periodic cubic through the declared distances. The part's rail cycle,
    // the column strip and the exact band all read this one field.
    const railField: IAutoMovieConstructionPortField.IField =
      node.rails === undefined
        ? constantConstructionPortField(rail)
        : periodicConstructionPortField(
            node.rails.map(
              (x: number): number => end + into * x * CONSTRUCTION_VIEWS_SCALE,
            ),
          );
    const profile: ((psi: number) => number) | undefined =
      node.rails === undefined
        ? undefined
        : (psi: number): number => railField.at(psi)[0];
    function railAt(psi: number): number {
      return profile === undefined ? rail : profile(psi);
    }
    const [first, last]: [number, number] = part.domain ?? [
      chain.layers[0]!.y,
      chain.layers[chain.layers.length - 1]!.y,
    ];
    const reach: number[] =
      node.rails === undefined
        ? [rail]
        : Array.from(
            { length: 8 * node.rails.length },
            (_: unknown, j: number): number =>
              railAt((2 * Math.PI * j) / (8 * node.rails!.length)),
          );
    if (!reach.every((s: number): boolean => s > first && s < last))
      return fail(
        `the part face ${node.partFace}'s rail at stations ${Math.min(...reach)} to ${Math.max(...reach)} mm leaves its domain [${first}, ${last}] mm`,
      );

    // The port curve on the host's chart (station mm, phase rad) and its
    // chart direction toward the curve's centre, per unit of transverse.
    // A bent loop is the plain ellipse of its semi-axes and shape on the host read in its sheared chart (`IAutoMovieConstructionPortLoop.bend`):
    // the curve, ribbons and band read that chart, and every host chart address the port writes moves back to the host's own.
    const original: IAutoMovieSolidSurface = body.faces[hostIndex]!.surface;
    const { bend, ...plain }: IAutoMovieConstructionPortLoop = node.loop;
    const shear: IShearConstructionPortHost | null =
      bend === undefined
        ? null
        : shearConstructionPortHost(
            original,
            node.loop,
            Math.max(1, ...(node.loop.shape ?? [])),
          );
    const host: IAutoMovieSolidSurface = shear?.surface ?? original;
    function toHost(point: readonly [number, number]): [number, number] {
      return shear === null ? [point[0], point[1]] : shear.toHost(point);
    }
    function fromHost(u: number, v: number): [number, number] {
      return shear === null ? [u, v] : shear.fromHost(u, v);
    }
    const creaseUnit: AutoMovieVector3Tuple | null | undefined =
      node.crease === undefined
        ? undefined
        : AutoMovieGeometrySolidVector.unit(node.crease);
    if (creaseUnit === null) return fail("the crease direction has no length");
    const crease: AutoMovieVector3Tuple | undefined = creaseUnit;
    const n: number = node.count;
    const turn: number = 2 * Math.PI;
    function clock(k: number): number {
      return (turn * k) / n;
    }
    // The port curve, the one owner of the host's seam: its columns are its samples, the host's hole reads it between them, and the
    // exact band's start edge is the host on it (`AutoMovieGeometryConstructionPortCurve.curve`).
    const curveResult: ReturnType<
      typeof AutoMovieGeometryConstructionPortCurve.curve
    > = curveConstructionPortCurve(plain, n, host.period);
    observe(curveResult);
    if (!curveResult.success) return fail(curveResult);
    const portCurve: IAutoMovieConstructionPortCurve.ICurve = curveResult.value;
    const { addresses: chart, inward }: IAutoMovieConstructionPortCurve.ICurve =
      portCurve;
    const jets: IAutoMovieSolidSurface.IJet[] = [];
    for (const [u, v] of chart) {
      const sampled: ReturnType<typeof host.jet> = host.jet(u, v);
      observe(sampled);
      if (!sampled.success) return fail(sampled);
      jets.push(sampled.value);
    }
    // The collar's rings and the rims the band starts from (`collarConstructionPortRings`): where the band leaves as a crease, the
    // rims recess from the host on the curve to the apex where the slit's two sides meet.
    const rings: ReturnType<typeof collarConstructionPortRings> | null =
      node.collar === undefined
        ? null
        : collarConstructionPortRings(
            host,
            portCurve,
            node.collar.map((x: number): number => x * CONSTRUCTION_VIEWS_SCALE),
            crease,
          );
    observe(rings);
    if (rings !== null && !rings.success) return fail(rings);
    const loop: AutoMovieVector3Tuple[] =
      rings === null
        ? jets.map(
            (j: IAutoMovieSolidSurface.IJet): AutoMovieVector3Tuple => [
              j.p[0],
              j.p[1],
              j.p[2],
            ],
          )
        : rings.value.rims;
    function near(
      k: number,
      L: number,
    ): IAutoMovieResult<IAutoMovieBlendCrossJet, IAutoMovieGeometryError, null> {
      const j: IAutoMovieSolidSurface.IJet = jets[k]!;
      // A crease's ribbon is the straight ray along its direction from the rim, as long as the column's chord.
      if (crease !== undefined)
        return {
          success: true,
          value: {
            point: [loop[k]![0], loop[k]![1], loop[k]![2]],
            first: AutoMovieGeometrySolidVector.scale(crease, L),
            second: [0, 0, 0],
          },
        };
      const [du, dv]: [number, number] = inward[k]!;
      const speed: number = AutoMovieGeometrySolidVector.norm(
        AutoMovieGeometrySolidVector.combine([
          [du, j.u],
          [dv, j.v],
        ]),
      );
      if (speed <= 0)
        return refuseGeometry("construction", `column ${k}: the host's chart direction into the port has no speed`);
      return {
        success: true,
        value: solidRibbonFromJet(j, du, dv, L / speed),
      };
    }
    // The band's outward side at clock 0: the host's own outside where the band runs on from it, and where it leaves as a crease, the
    // host's direction into the loop, the open side of the rim the band turns down from.
    const outward: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      crease === undefined
        ? AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.cross(jets[0]!.u, jets[0]!.v),
            host.orientation,
          )
        : AutoMovieGeometrySolidVector.combine([
            [inward[0]![0], jets[0]!.u],
            [inward[0]![1], jets[0]!.v],
          ]),
    );
    if (outward === null)
      return fail(
        "the host's tangent plane at the port's clock origin is degenerate",
      );
    const bandResult: ReturnType<typeof stripConstructionSplitBand> = stripConstructionSplitBand(
      node.band,
      loop,
      near,
      outward,
      {
        surface: part,
        station: rail,
        into,
        ...(profile === undefined
          ? {}
          : { along: (psi: number) => ({ success: true as const, value: profile(psi) }) }),
      },
      undefined,
      node.correspondence ?? "angle",
      node.ribbons ?? "common",
    );
    observe(bandResult);
    if (!bandResult.success) return fail(bandResult, `band ${node.band}: `);
    const band: typeof bandResult.value = bandResult.value;

    // The band's face: the exact band on both seams (`AutoMovieGeometryConstructionPortBand`), the column strip's own values joined round the
    // loop.
    const built: ReturnType<typeof AutoMovieGeometryConstructionPortBand.create> =
      createConstructionPortBand({
        name: node.band,
        host,
        curve: portCurve,
        child: { surface: part, rail: railField, into },
        childPhases: band.childPhases,
        field: band.field,
        length: band.length,
        orientation: band.surface.orientation,
        ...(crease === undefined ? {} : { crease }),
        ...(crease === undefined || rings === null
          ? {}
          : {
              recess: loop.map(
                (
                  rim: AutoMovieVector3Tuple,
                  k: number,
                ): AutoMovieVector3Tuple =>
                  AutoMovieGeometrySolidVector.sub(rim, jets[k]!.p),
              ),
            }),
      });
    observe(built);
    if (!built.success) return fail(built, `band ${node.band}: `);
    const exact: IAutoMovieConstructionBandEdge = built.value;

    // A profiled band: the exact band carried in by the profiles' displacement, the profiled column strip less the plain one, its
    // cross sections laid along the exact band's normal. The seams and their readers stay the exact band's.
    const shapedResult: ReturnType<typeof profiledConstructionSplitBand> | null =
      (node.profiles ?? []).length === 0
        ? null
        : profiledConstructionSplitBand(
            band,
            (node.profiles ?? []).map(
              (
                p: IAutoMovieConstructionBandProfile,
              ): IAutoMovieConstructionBandProfile64 => ({
                ...p,
                knots: p.knots.map(
                  ([t, depth]: [number, number]): [number, number] => [
                    t,
                    depth * CONSTRUCTION_VIEWS_SCALE,
                  ],
                ),
              }),
            ),
            exact.surface,
          );
    // A band without profiles has no profiled result to refuse.
    observe(shapedResult);
    if (shapedResult !== null && !shapedResult.success)
      return fail(shapedResult, `band ${node.band}: `);
    const shaped: IAutoMovieConstructionSplitBand.IProfiled | null =
      shapedResult === null ? null : shapedResult.value;
    const surface: IAutoMovieSolidSurface =
      shaped === null
        ? exact.surface
        : carriedConstructionPortBand(
            exact.surface,
            shaped.surface,
            band.surface,
          );
    // The last station is the band's length itself, where its end cycle stands: `(L rows) / rows` can fall an ulp short of `L`, and the
    // grid then fences a second ring an ulp inside the end cycle, a sliver no triangulation can open.
    const stations: number[] = Array.from(
      { length: node.rows + 1 },
      (_: unknown, i: number): number =>
        i === node.rows ? band.length : (band.length * i) / node.rows,
    );
    const published: IAutoMovieLoftChain = {
      ...(shaped === null ? band.chain : shaped.chain),
      solid: { surface, stations },
    };

    // Shared vertices: the port curve on the host, the rail on the part.
    const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
    const hostOwner: number = AutoMovieGeometrySolidMeshWrite.owner(
      mesh,
      original,
    );
    const hostChart: [number, number][] = chart.map(toHost);
    const hole: number[] = hostChart.map(
      (c: [number, number], k: number): number =>
        AutoMovieGeometrySolidMeshWrite.vertex(
          mesh,
          loop[k]!,
          hostOwner,
          c[0],
          c[1],
        ),
    );
    // The collar (`IAutoMovieConstructionPort.collar`): rings of the host's own vertices out from the curve, met at a crease's apex, the
    // host between the curve and the last ring meshed by the port's columns, each quad cut along its shorter diagonal and turned as the
    // host faces.
    let edge: number[] = hole;
    let edgeChart: [number, number][] = hostChart;
    if (rings !== null && rings.success) {
      const laid: number[][] = [hole];
      rings.value.charts.forEach(
        (charts: [number, number][], r: number): void => {
          edgeChart = charts.map(toHost);
          laid.push(
            rings.value.points[r]!.map(
              (at: AutoMovieVector3Tuple, k: number): number =>
                AutoMovieGeometrySolidMeshWrite.vertex(
                  mesh,
                  at,
                  hostOwner,
                  edgeChart[k]![0],
                  edgeChart[k]![1],
                ),
            ),
          );
        },
      );
      edge = laid.at(-1)!;
      function at(index: number): AutoMovieVector3Tuple {
        return [
          mesh.positions[3 * index]!,
          mesh.positions[3 * index + 1]!,
          mesh.positions[3 * index + 2]!,
        ];
      }
      const strip: [number, number, number][] = [];
      const creased: boolean = node.crease !== undefined && n % 4 === 0;
      const quarter: number = n / 4;
      for (let r: number = 0; r + 1 < laid.length; ++r)
        for (let k: number = 0; k < n; ++k) {
          const a: number = laid[r]![k]!;
          const b: number = laid[r]![(k + 1) % n]!;
          const c: number = laid[r + 1]![(k + 1) % n]!;
          const d: number = laid[r + 1]![k]!;
          const first: number = AutoMovieGeometrySolidVector.distance(
            at(a),
            at(c),
          );
          const other: number = AutoMovieGeometrySolidVector.distance(
            at(b),
            at(d),
          );
          const useFirst: boolean = creased
            ? first < other * (1 - 1e-9)
              ? true
              : other < first * (1 - 1e-9)
                ? false
                : (Math.floor(k / quarter) & 1) === 1
            : first <= other;
          if (useFirst) strip.push([a, b, c], [a, c, d]);
          else strip.push([a, b, d], [b, c, d]);
        }
      const turned: number = body.faces[hostIndex]!.inverted === true ? -1 : 1;
      const facings: AutoMovieVector3Tuple[] = [];
      for (const tri of strip) {
        const faced = AutoMovieGeometrySolidMeshWrite.facing(
          mesh,
          original,
          tri,
        );
        observe(faced);
        if (!faced.success) return fail(faced);
        facings.push(AutoMovieGeometrySolidVector.scale(faced.value, turned));
      }
      AutoMovieGeometrySolidMeshWrite.emit(
        mesh,
        strip,
        (t: number): AutoMovieVector3Tuple => facings[t]!,
      );
    }
    const partOwner: number = AutoMovieGeometrySolidMeshWrite.owner(mesh, part);
    const ring: number[] = [];
    for (const psi of band.childPhases) {
      const station: number = railAt(psi);
      const sampled: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(
        part,
        station,
        psi,
      );
      observe(sampled);
      if (!sampled.success) return fail(sampled);
      ring.push(
        AutoMovieGeometrySolidMeshWrite.vertex(
          mesh,
          sampled.value,
          partOwner,
          station,
          psi,
        ),
      );
    }
    const face: number =
      body.faces.push({
        surface,
        stations,
        phases: Array.from({ length: n }, (_: unknown, k: number): number =>
          clock(k),
        ),
        cycles: [],
      }) - 1;

    // The host's hole along the port curve: it keeps the outside of the curve itself between its vertices, and maps a point inside to
    // the band's start edge at the clock of its radial foot, where the band stands on the host's same point. With a collar it stands
    // on the last ring, a polygon of the host's own points kept by its chords, and a point across a segment maps to the band's start
    // edge at the segment's clocks, where the collar leads.
    body.faces[hostIndex]!.cycles.push({
      kind: "hole",
      vertices: edge,
      chart: edgeChart.map((c: [number, number]): [number, number] => [
        c[0],
        c[1],
      ]),
      neighbours: edge.map(
        (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
          face,
          from: [0, clock(k)],
          to: [0, clock(k + 1)],
        }),
      ),
      ...(node.collar !== undefined
        ? {}
        : {
            exact: {
              count: n,
              kept: (u, v) => ({
                success: true,
                value: !portCurve.inside(...fromHost(u, v)),
              }),
              across: (u, v) => ({
                success: true,
                value: { u: 0, v: portCurve.clock(...fromHost(u, v)) },
              }),
            },
          }),
    });

    // The band's two station-end cycles.
    const sign: number = Math.sign(
      band.childPhases[n - 1]! - band.childPhases[0]!,
    );
    body.faces[face]!.cycles.push(
      {
        kind: "start",
        vertices: hole.slice(),
        chart: hole.map((_: number, k: number): [number, number] => [
          0,
          clock(k),
        ]),
        neighbours: hole.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
            face: hostIndex,
            from: hostChart[k]!,
            to: hostChart[(k + 1) % n]!,
          }),
        ),
        // Its station-0 line is already exact; a point before it maps to the host on the port curve at its own clock.
        exact: {
          count: n,
          across: (_, v) => {
            const [u, phase]: [number, number] = toHost(portCurve.at(v).point);
            return { success: true, value: { u, v: phase } };
          },
        },
      },
      {
        kind: "end",
        vertices: ring.slice(),
        chart: ring.map((_: number, k: number): [number, number] => [
          band.length,
          clock(k),
        ]),
        neighbours: ring.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
            face: index,
            from: [railAt(band.childPhases[k]!), band.childPhases[k]!],
            to: [
              railAt(band.childPhases[(k + 1) % n]!),
              k + 1 < n
                ? band.childPhases[k + 1]!
                : band.childPhases[0]! + sign * turn,
            ],
          }),
        ),
        // Its station-L line is already exact; a point past it maps to the part's rail at the band's correspondence of its clock.
        exact: {
          count: n,
          across: (_, v) => exact.rail(v),
        },
      },
    );

    // The part's rail cycle in increasing part phase.
    const rising: boolean = sign > 0;
    const order: number[] = Array.from(
      { length: n },
      (_: unknown, j: number): number => (rising ? j : n - 1 - j),
    );
    body.faces[index]!.cycles.push({
      kind,
      vertices: order.map((k: number): number => ring[k]!),
      chart: order.map((k: number): [number, number] => [
        railAt(band.childPhases[k]!),
        band.childPhases[k]!,
      ]),
      // A curved rail is the exact curve the band ends on between its columns (each column ends on it, `AutoMovieGeometryConstructionSplitBand.strip`,
      // and the band's chain runs between them), so the part keeps the stations past that curve, not past the chords through the columns:
      // on a curved seam those chords stand past the band's end mid-column, which leaves a strip of the part that belongs to neither
      // face, and a slit cutter's host rail crosses the seam through it. A straight rail's chords are the rail itself.
      ...(profile === undefined
        ? {}
        : {
            along: (v: number) => ({ success: true as const, value: railAt(v) }),
          }),
      // A point past the rail maps to the band's end edge at the clock whose rail point stands at its phase.
      exact: {
        count: n,
        across: (_, v) => ({
          success: true,
          value: { u: band.length, v: exact.clock(v) },
        }),
      },
      neighbours: order.map(
        (k: number, j: number): IAutoMovieSolidCycle.INeighbour => {
          const next: number = order[(j + 1) % n]!;
          return {
            face,
            from: [band.length, clock(k)],
            to: [
              band.length,
              clock(next) + (j + 1 === n ? (rising ? turn : -turn) : 0),
            ],
          };
        },
      ),
    });
    if (node.recess === true)
      for (const cavity of body.faces.slice(snapshot.faces, face))
        cavity.inverted = cavity.inverted !== true;
    state.faces.set(node.band, face);
    state.chains.set(node.band, published);
    state.chainList.push(published);
    state.chainSurfaces.push(surface);
  } catch (error: unknown) {
    restoreConstructionState(body, state, snapshot);
    throw error;
  }
}
