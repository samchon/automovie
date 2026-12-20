import {
  AutoMovieGeometryLoftStations,
  AutoMovieGeometrySolidChain,
  AutoMovieGeometrySolidMesh,
  AutoMovieGeometrySolidMeshTessellate,
  AutoMovieGeometrySolidMeshWrite,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanSurfaceBoundary,
  IAutoMovieHumanSurfaceContext,
  IAutoMovieHumanSurfaceMerge,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { humanLoftMeshGroup } from "../../loft-sampling/loft-mesh/humanLoftMeshGroup";
import { humanBodySurfaceReadCapHeight } from "../body-surface-read/humanBodySurfaceReadCapHeight";
import type { IHumanBodySurfaceSolidsBridge } from "./IHumanBodySurfaceSolidsBridge";
import type { IHumanBodySurfaceSolidsGroup } from "./IHumanBodySurfaceSolidsGroup";
import type { IHumanBodySurfaceSolidsPole } from "./IHumanBodySurfaceSolidsPole";
import type { IHumanBodySurfaceSolidsRings } from "./IHumanBodySurfaceSolidsRings";

/**
 * Draw every merge's seam and faces into the body's mesh.
 *
 * @param context The body's surface context.
 * @returns Every broken premise.
 */
export function humanBodySurfaceSolidsDraw(
  context: IAutoMovieHumanSurfaceContext,
  calibration: IAutoMovieHumanBodyCalibration,
): IAutoMovieResult<IAutoMovieLoftContract.IDiagnostic[], IAutoMovieSolidMesh.IError> {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const errors: IAutoMovieSolidMesh.IError[] = [];
  const warnings: IAutoMovieSolidMesh.IError[] = [];
  const merges: IAutoMovieHumanSurfaceMerge[] = calibration.merges ?? [];
  if (merges.length === 0 && (calibration.bodies ?? []).length === 0)
    return { success: true, value: diagnostics };
  function report(
    contract: string, detail: string,
    finding?: IAutoMovieSolidMesh.IError,
  ): void {
    const error: IAutoMovieSolidMesh.IError = finding ?? {
      domain: "geometry", kind: "mesh", severity: "error",
      path: `body.solids.${contract}`, value: undefined,
      expected: "Admitted source surfaces for the required mesh.",
      reason: detail,
      fix: "Correct the named body surface or its boundary.",
    };
    diagnostics.push({
      producer: "body.solids",
      level: 7,
      contract,
      detail,
      findings: [error],
    });
    errors.push(error);
  }

  // Each named chain's surface once.
  const names: Set<string> = new Set();
  for (const merge of merges) {
    names.add(merge.host);
    names.add(merge.part);
    names.add(merge.blend);
  }
  for (const body of calibration.bodies ?? []) {
    for (const point of body.points) names.add(point.chain);
    for (const face of body.faces) names.add(face.chain);
  }
  const surfaces: Map<string, IAutoMovieSolidSurface | null> = new Map();
  for (const name of names) {
    const chain: IAutoMovieLoftChain | undefined = context.chains.get(name);
    const made: ReturnType<typeof AutoMovieGeometrySolidChain.surface> | undefined =
      chain === undefined ? undefined : AutoMovieGeometrySolidChain.surface(chain);
    if (made?.warnings !== undefined) warnings.push(...made.warnings);
    if (made === undefined) report("solid chains", `${name} is missing`);
    else if (!made.success)
      for (const error of made.errors)
        report("solid chains", `${name}: ${error.reason}`, error);
    surfaces.set(name, made?.value ?? null);
  }

  // Seams first: their rails become the faces' trims.
  const mesh: IAutoMovieSolidMesh.IMesh = AutoMovieGeometrySolidMesh.create();
  const groups: IHumanBodySurfaceSolidsGroup[] = [];
  const loops: Map<string, IAutoMovieSolidMesh.ILoop[]> = new Map();
  const domains: Map<string, IAutoMovieSolidMesh.ILoop[]> = new Map();
  const grids: Map<
    string,
    NonNullable<IAutoMovieSolidBody.IPublished["faces"][number]["grid"]>
  > = new Map();
  const inverted: Set<string> = new Set();
  for (const m of merges) {
    const host: IAutoMovieSolidSurface | null = surfaces.get(m.host) ?? null;
    const part: IAutoMovieSolidSurface | null = surfaces.get(m.part) ?? null;
    const blend: IAutoMovieSolidSurface | null = surfaces.get(m.blend) ?? null;
    if (host === null || part === null || blend === null) continue;
    const start: number = mesh.indices.length;
    const joined: ReturnType<typeof AutoMovieGeometrySolidMeshTessellate.seam> = AutoMovieGeometrySolidMeshTessellate.seam(
      mesh,
      {
        host,
        part,
        blend,
        length: m.length,
        hostLoop: m.hostLoop,
        partLoop: m.partLoop,
        rows: m.rows,
      },
    );
    if (joined.warnings !== undefined) warnings.push(...joined.warnings);
    if (!joined.success) {
      for (const error of joined.errors)
        report("solid seam", `${m.blend}: ${error.reason}`, error);
      continue;
    }
    groups.push({ name: `${m.blend}/solid`, start });
    loops.set(m.host, [...(loops.get(m.host) ?? []), joined.value.host]);
    loops.set(m.part, [...(loops.get(m.part) ?? []), joined.value.part]);
    if (m.diff === true) inverted.add(m.part);
  }

  // Each published body: one vertex per shared boundary point, and its
  // faces' original domain sides and actual cuts in their distinct roles.
  for (const body of calibration.bodies ?? []) {
    // A full draw needs every published row once. Copy each borrowed point
    // straight into the private mesh before another callback can overwrite it.
    // The new vertex ordinals are contiguous until we commit the face loops.
    const start: number = mesh.positions.length / 3;
    const owners: number = mesh.owners.length;
    let valid: boolean = true;
    let previous: IAutoMovieSolidSurface | undefined;
    let owner: number = -1;
    for (const source of body.points) {
      const surface: IAutoMovieSolidSurface | null | undefined = surfaces.get(
        source.chain,
      );
      if (!surface) {
        valid = false;
        continue;
      }
      const u: number = source.chart[0];
      const v: number = source.chart[1];
      const sample: ReturnType<typeof AutoMovieGeometrySolidMeshTessellate.point> =
        AutoMovieGeometrySolidMeshTessellate.point(surface, u, v);
      if (sample.warnings !== undefined) warnings.push(...sample.warnings);
      if (!sample.success) {
        for (const error of sample.errors)
          report("solid boundary", `${source.chain}: ${error.reason}`, error);
        valid = false;
        continue;
      }
      if (!valid) continue;
      if (previous !== surface) {
        owner = AutoMovieGeometrySolidMeshWrite.owner(mesh, surface);
        previous = surface;
      }
      AutoMovieGeometrySolidMeshWrite.vertex(mesh, sample.value, owner, u, v);
    }
    // Reject foreign ordinals before adding the base. A negative index could
    // otherwise silently bind a vertex from the preceding body.
    for (const face of body.faces) {
      if (!surfaces.get(face.chain)) valid = false;
      check(face.cycles);
      if (face.domainLoops !== undefined) check(face.domainLoops);
    }
    function check(
      cycles: readonly IAutoMovieSolidBody.IPublishedFaceCycle[],
    ): void {
      for (const cycle of cycles)
        for (const index of cycle.points)
          if (
            !Number.isSafeInteger(index) ||
            index < 0 ||
            index >= body.points.length
          ) {
            report(
              "solid boundary",
              `${body.name}: missing boundary point ${index}`,
            );
            valid = false;
          }
    }
    if (!valid) {
      mesh.positions.length = 3 * start;
      mesh.coordinates.length = 3 * start;
      mesh.owners.length = owners;
      continue;
    }
    for (const f of body.faces) {
      /**
       * Both roles retain the same published point identities and this-face
       * chart.
       */
      function restore(
        c: IAutoMovieSolidBody.IPublished["faces"][number]["cycles"][number],
      ): IAutoMovieSolidMesh.ILoop {
        return {
          kind: c.kind,
          vertices: c.points.map((k: number): number => start + k),
          chart: c.chart,
        };
      }
      const trims: IAutoMovieSolidMesh.ILoop[] = f.cycles.map(restore);
      loops.set(f.chain, [...(loops.get(f.chain) ?? []), ...trims]);
      if (f.domainLoops !== undefined)
        domains.set(f.chain, [
          ...(domains.get(f.chain) ?? []),
          ...f.domainLoops.map(restore),
        ]);
      if (f.grid !== undefined) grids.set(f.chain, f.grid);
      if (f.inverted === true) inverted.add(f.chain);
    }
  }

  // Then every host and part chain as one trimmed face. An end that an
  // event owns (a contact ring at the chain's far end, made before this
  // step by the events' ring loft) keeps that ring: the face's grid stops
  // one station short of it and its edge there is bridged to the ring's
  // shared vertices.
  const poles: IHumanBodySurfaceSolidsPole[] = [];
  const bridges: IHumanBodySurfaceSolidsBridge[] = [];
  for (const [name, trims] of loops) {
    const chain: IAutoMovieLoftChain = context.chains.get(name)!;
    const s: IAutoMovieSolidSurface = surfaces.get(name)!;
    const grid: IAutoMovieSolidBody.IPublished["faces"][number]["grid"] =
      grids.get(name);
    const first: number = chain.layers[0]!.y;
    const last: number = chain.layers[chain.layers.length - 1]!.y;
    function ringOf(end: "bottom" | "top"): number[] | null {
      const b: IAutoMovieHumanSurfaceBoundary | undefined =
        context.boundaries.get(`${name}:${end}`);
      return b !== undefined && (b.kind === "own" || b.kind === "inherited")
        ? b.ring
        : null;
    }
    const rings: IHumanBodySurfaceSolidsRings = {
      bottom: ringOf("bottom"),
      top: ringOf("top"),
    };
    const bottomTip: number | null =
      rings.bottom === null
        ? humanBodySurfaceReadCapHeight(chain, "bottom")
        : null;
    const topTip: number | null =
      rings.top === null ? humanBodySurfaceReadCapHeight(chain, "top") : null;

    // Retained positive cap sections share the actual public Point0 owner.
    // Only the exact collapsed tips are left to the endpoint fan; event
    // boundaries do not restore an end that assembly already cut away.
    const generated: ReturnType<typeof AutoMovieGeometryLoftStations.bisect> | null = chain.solid === undefined
      ? AutoMovieGeometryLoftStations.bisect(
          chain,
          grid?.stations[0] ?? bottomTip ?? first,
          grid?.stations[1] ?? topTip ?? last,
          context.tolerance,
        )
      : null;
    if (generated?.warnings !== undefined) warnings.push(...generated.warnings);
    if (generated !== null && !generated.success) {
      for (const error of generated.errors)
        report("face stations", `${name}: ${error.reason}`, error);
      continue;
    }
    let stations: number[] = (generated?.value ?? chain.solid!.stations).filter(
      (station: number): boolean =>
        station !== bottomTip && station !== topTip,
    );
    if (grid === undefined && rings.bottom !== null)
      stations = stations.slice(1);
    if (grid === undefined && rings.top !== null)
      stations = stations.slice(0, -1);
    if (stations.length < 2) {
      report(
        "closed face",
        `${name}: its event rings leave ${stations.length} stations of its own`,
      );
      continue;
    }
    const phases: number[] = Array.from(
      { length: chain.samples },
      (_: unknown, k: number): number =>
        grid === undefined
          ? (2 * Math.PI * k) / chain.samples
          : grid.phases[0] +
            (s.period !== undefined
              ? (s.period * k) / chain.samples
              : ((grid.phases[1] - grid.phases[0]) * k) /
                (chain.samples - 1)),
    );
    const start: number = mesh.indices.length;
    const drawn: ReturnType<typeof AutoMovieGeometrySolidMesh.face> = AutoMovieGeometrySolidMesh.face(
      mesh,
      {
        surface: s,
        stations,
        phases,
        loops: trims,
        domainLoops: domains.get(name),
        inverted: inverted.has(name),
      },
    );

    if (drawn.warnings !== undefined) warnings.push(...drawn.warnings);

    if (!drawn.success)
      for (const error of drawn.errors)
        report("face triangulation", `${name}: ${error.reason}`, error);
    if (drawn.value === null) continue;
    groups.push({ name: `${name}/solid`, start });
    // An open end meets its event's ring, closes on the chain's pole, or is reported.
    for (const boundary of drawn.value) {
      const cycle: number[] = boundary.vertices;
      const end: "bottom" | "top" | null = boundary.end;
      if (cycle.length === 0 || end === null) continue;
      const station: number = boundary.chart[0]![0];
      const ring: number[] | null = rings[end];
      if (ring !== null) {
        const j: ReturnType<typeof s.jet> = s.jet(
          station,
          boundary.chart[0]![1],
        );
        if (j.warnings !== undefined) warnings.push(...j.warnings);
        if (!j.success) {
          for (const error of j.errors)
            report("face bridge", `${name}: ${error.reason}`, error);
          continue;
        }
        const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
          j.value.u,
          j.value.v,
        );
        const sign: number = s.orientation * (inverted.has(name) ? -1 : 1);
        bridges.push({
          chain: name,
          ring,
          cycle,
          out: [n[0] * sign, n[1] * sign, n[2] * sign],
        });
        continue;
      }
      const pole: IAutoMovieLoftChain["pole"] =
        chain.pole?.end === end
          ? chain.pole
          : chain.opposite?.end === end
            ? chain.opposite
            : undefined;
      if (pole === undefined) {
        report(
          "closed face",
          `${name}: its ${end} end at station ${station} mm is left open by its trims and has no pole`,
        );
        continue;
      }
      const apex: number = mesh.positions.length / 3;
      mesh.positions.push(...pole.point);
      mesh.coordinates.push(Infinity, Infinity, Infinity);
      poles.push({
        at: apex,
        chain: name,
        station: pole.source?.station ?? (end === "bottom" ? first : last),
        point: pole.point,
      });
      const fan: [number, number, number][] = cycle.map(
        (v: number, k: number): [number, number, number] => [
          v,
          cycle[(k + 1) % cycle.length]!,
          apex,
        ],
      );
      AutoMovieGeometrySolidMeshTessellate.close(mesh, fan, s, inverted.has(name));
    }
  }

  // Into the body's buffers, owners turned into chain indices.
  const offset: number = context.mesh.positions.length / 3;
  while (context.coordinates.length < 3 * offset)
    context.coordinates.push(Infinity);
  const chainOf: number[] = mesh.owners.map(
    (o: IAutoMovieSolidMesh.IOwner): number => context.indices.get(o.name)!,
  );
  // One by one: a spread of a whole mesh's buffer overflows the call stack.
  for (const x of mesh.positions) context.mesh.positions.push(x);
  for (let v: number = 0; v < mesh.coordinates.length / 3; v++) {
    const owner: number = mesh.coordinates[3 * v]!;
    context.coordinates.push(
      owner !== Infinity ? chainOf[owner]! : Infinity,
      mesh.coordinates[3 * v + 1]!,
      mesh.coordinates[3 * v + 2]!,
    );
  }
  for (const p of poles) {
    context.coordinates[3 * (offset + p.at)] = context.indices.get(p.chain)!;
    context.coordinates[3 * (offset + p.at) + 1] = p.station;
  }
  groups.forEach((g: IHumanBodySurfaceSolidsGroup, k: number): void => {
    humanLoftMeshGroup(context.mesh, g.name);
    const end: number = groups[k + 1]?.start ?? mesh.indices.length;
    for (let i: number = g.start; i < end; i++)
      context.mesh.indices.push(mesh.indices[i]! + offset);
  });

  // The bands to the event rings, on the body's buffers where the rings live.
  const view: IAutoMovieSolidMesh.IMesh = {
    positions: context.mesh.positions,
    indices: [],
    coordinates: [],
    owners: [],
  };
  for (const b of bridges) {
    humanLoftMeshGroup(context.mesh, `${b.chain}/solid`);
    const band: [number, number, number][] = AutoMovieGeometrySolidMeshTessellate.bridge(
      view,
      b.ring,
      b.cycle.map((v: number): number => v + offset),
      b.out,
    );
    for (const t of band) context.mesh.indices.push(t[0], t[1], t[2]);
  }
  return errors.length === 0
    ? { success: true, value: diagnostics, warnings }
    : { success: false, value: diagnostics, errors, warnings };
}
