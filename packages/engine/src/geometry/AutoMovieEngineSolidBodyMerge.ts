import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftContract,
  IAutoMovieResult,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidBlendChain,
  IAutoMovieSolidBody,
  IAutoMovieSolidClip,
  IAutoMovieSolidCycle,
  IAutoMovieSolidJoin,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidBlendChain } from "./AutoMovieEngineSolidBlendChain";
import { AutoMovieEngineSolidBlendGuide } from "./AutoMovieEngineSolidBlendGuide";
import { AutoMovieEngineSolidBlendRail } from "./AutoMovieEngineSolidBlendRail";
import { AutoMovieEngineSolidChain } from "./AutoMovieEngineSolidChain";
import { AutoMovieEngineSolidClip } from "./AutoMovieEngineSolidClip";
import { AutoMovieEngineSolidCycle } from "./AutoMovieEngineSolidCycle";
import { AutoMovieEngineSolidDiff } from "./AutoMovieEngineSolidDiff";
import { AutoMovieEngineSolidJoin } from "./AutoMovieEngineSolidJoin";
import { AutoMovieEngineSolidMerge } from "./AutoMovieEngineSolidMerge";
import { AutoMovieEngineSolidMeshWrite } from "./AutoMovieEngineSolidMeshWrite";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";

/** Existing transactional body assembly and frozen host snapshots. */
export namespace AutoMovieEngineSolidBodyMerge {
  /**
   * The body as an atlas of its faces, leaving one out (the part of a merge
   * that is already a face).
   *
   * @param body The body.
   * @param without A face index to leave out, or -1.
   * @returns The atlas and the body index of each atlas face.
   */
  export function atlas(
    body: IAutoMovieSolidBody.IBody,
    without: number = -1,
  ): IAutoMovieSolidBody.IAtlasResult {
    /*
     * Included body face identifiers in original order.
     */
    const index: number[] = body.faces
      .map((_: IAutoMovieSolidBody.IFace, k: number): number => k)
      .filter((k: number): boolean => k !== without);

    /*
     * Translate a body identifier into this atlas's face index.
     */
    const back: Map<number, number> = new Map(
      index.map((k: number, i: number): [number, number] => [k, i]),
    );
    // The faces as they stand now: a join keeps reading this atlas after the
    // merge trims its host, and must still see the host untrimmed there.

    /*
     * Detached cycles preserve the host before later body clipping.
     */
    const frozen: IAutoMovieSolidBody.IFace[] = index.map(
      (k: number): IAutoMovieSolidBody.IFace => ({
        ...body.faces[k]!,
        sourceAtlas:
          body.faces[k]!.sourceAtlas === undefined
            ? undefined
            : { ...body.faces[k]!.sourceAtlas! },
        cycles: body.faces[k]!.cycles.map(AutoMovieEngineSolidCycle.copy),
      }),
    );

    /*
     * Read one captured face without consulting later body edits.
     */
    function face(i: number): IAutoMovieSolidBody.IFace {
      return frozen[i]!;
    }
    return {
      index,
      atlas: {
        name: body.name,
        // A cut's wall stands in the body the other way out: outside it is the cutter's own inside.
        faces: index.map((k: number): IAutoMovieSolidSurface => {
          const { surface, inverted }: IAutoMovieSolidBody.IFace =
            body.faces[k]!;
          return inverted === true
            ? { ...surface, orientation: surface.orientation === 1 ? -1 : 1 }
            : surface;
        }),
        kept: (i: number, u: number, v: number): boolean => kept(face(i), u, v),
        across: (
          i: number,
          u: number,
          v: number,
        ): IAtlasAcrossResult | null => {
          // The nearest segment of a cycle the point lies past.

          /*
           * Captured face whose rejected cycles may supply a neighbour.
           */
          const f: IAutoMovieSolidBody.IFace = face(i);
          const original: IAutoMovieSolidBody.IFace["sourceAtlas"] =
            f.sourceAtlas;
          if (
            original !== undefined &&
            !original.atlas.kept(original.face, u, v)
          ) {
            const next: ReturnType<IAutoMovieSolidAtlas["across"]> =
              original.atlas.across(original.face, u, v);
            if (next === null) return null;
            const target: number | undefined = back.get(
              original.offset + next.face,
            );
            return target === undefined
              ? null
              : { face: target, u: next.u, v: next.v };
          }

          /*
           * Nearest violated-cycle chart foot encountered so far.
           */
          let best: IAtlasBest | null = null;
          for (const c of f.cycles) {
            if (AutoMovieEngineSolidCycle.held(c, u, v, f.surface.period))
              continue;

            /** The intact owner's projection, or the polygon's chart foot. */
            const project: IAutoMovieSolidCycle.IExact["foot"] =
              c.segments === undefined && c.exact?.count === c.chart.length
                ? c.exact.foot
                : undefined;
            const foot: IAutoMovieSolidCycle.IFoot =
              project?.(u, v) ??
              AutoMovieEngineSolidCycle.foot(c, u, v, f.surface.period);
            if (best === null || foot.distance < best.foot.distance)
              best = { cycle: c, foot };
          }
          if (best === null) return null;

          /*
           * Neighbour paired with the chosen boundary segment.
           */
          const n: IAutoMovieSolidCycle.INeighbour =
            best.cycle.neighbours[best.foot.segment]!;

          /*
           * Included neighbour index, absent at an open or excluded face.
           */
          const to: number | undefined = back.get(n.face);
          if (to === undefined) return null;

          // A segment of a boundary one owner supplies to both faces maps the point by that owner's correspondence, between vertices
          // as well as at them (`AutoMovieEngineSolidCycle.piece`), so the point reached lies on the same physical boundary point as the
          // foot; a segment a clip made maps by its chord's share.
          const exact: IAutoMovieSolidCycle.IExact | null =
            AutoMovieEngineSolidCycle.piece(best.cycle, best.foot.segment)
              ?.exact ?? null;
          if (exact !== null) {
            const [eu, ev]: [number, number] = exact.across(u, v, best.foot, n);
            return { face: to, u: eu, v: ev };
          }

          /*
           * Affine foot share reused in the adjacent chart.
           */
          const s: number = best.foot.share;
          return {
            face: to,
            u: n.from[0] + s * (n.to[0] - n.from[0]),
            v: n.from[1] + s * (n.to[1] - n.from[1]),
          };
        },
      },
    };
  }

  /**
   * Merge or cut a part into the body.
   *
   * @param body The body; its faces, cycles and mesh grow in place.
   * @param input The merge.
   * @returns The blend or null with observed diagnostics. Returned rail/trim
   *   failures restore face count, copied cycles and mesh populations; thrown
   *   callbacks are not caught or rolled back.
   */
  export function merge(
    body: IAutoMovieSolidBody.IBody,
    input: IAutoMovieSolidBody.IMerge,
  ): IAutoMovieSolidBody.IMerged {
    /*
     * Diagnostics retained in their original production order.
     */
    const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
    // Returned rail/trim failures restore these populations; callback throws remain uncaught.

    /*
     * Original face population restored on a returned failure.
     */
    const faceCount: number = body.faces.length;

    /*
     * Cycle copies isolate rollback from in-place clipping.
     */
    const cycles: IAutoMovieSolidCycle.ICycle[][] = body.faces.map(
      (f: IAutoMovieSolidBody.IFace): IAutoMovieSolidCycle.ICycle[] =>
        f.cycles.map(AutoMovieEngineSolidCycle.copy),
    );

    /*
     * Scalar-array and owner populations, rather than vertex counts.
     */
    const lengths: [number, number, number, number] = [
      body.mesh.positions.length,
      body.mesh.coordinates.length,
      body.mesh.indices.length,
      body.mesh.owners.length,
    ];

    /*
     * Restore exactly the original checkpoint and return its diagnostic.
     */
    function fail(
      contract: string,
      detail: string,
    ): IAutoMovieSolidBody.IMerged {
      diagnostics.push({
        producer: `solid.body.${body.name}.${input.name}`,
        level: 6,
        contract,
        detail,
      });
      body.faces.length = faceCount;
      body.faces.forEach(
        (f: IAutoMovieSolidBody.IFace, i: number): void =>
          void (f.cycles = cycles[i]!),
      );
      [
        body.mesh.positions.length,
        body.mesh.coordinates.length,
        body.mesh.indices.length,
        body.mesh.owners.length,
      ] = lengths;
      return { blend: null, join: null, diagnostics };
    }

    // The part's face, and the host as the atlas of every other face.

    /*
     * Existing part index, or the original new-part sentinel.
     */
    const selected: IAutoMovieSolidBody.IMergePart =
      typeof input.part === "number"
        ? { type: "index", index: input.part }
        : input.part.type === undefined
          ? { type: "face", face: input.part }
          : input.part;
    if (
      selected.type === "index" &&
      (selected.index < 0 || selected.index >= body.faces.length)
    )
      return fail(
        "part",
        `face index ${selected.index} does not identify an existing face`,
      );
    const known: number = selected.type === "index" ? selected.index : -1;

    /*
     * Original part surface reference supplied to the join.
     */
    const partSurface: IAutoMovieSolidSurface =
      selected.type === "index"
        ? body.faces[selected.index]!.surface
        : selected.face.surface;

    /*
     * Frozen host atlas paired with its body-face identifiers.
     */
    const {
      atlas: host,
      index,
    }: { atlas: IAutoMovieSolidAtlas; index: number[] } = atlas(body, known);

    /*
     * Existing merge/diff result before a new body face is appended.
     */
    const joinInput: IAutoMovieSolidJoin.IInput = {
      ...input.join,
      part: partSurface,
      host: { type: "atlas", atlas: host },
    };
    const created: IAutoMovieSolidJoin.IResult = (
      input.kind === "merge" ? AutoMovieEngineSolidMerge : AutoMovieEngineSolidDiff
    ).create(joinInput);
    diagnostics.push(...created.diagnostics);
    if (created.join === null) return { blend: null, join: null, diagnostics };

    /*
     * Accepted join whose original callbacks supply the rails.
     */
    let join: IAutoMovieSolidJoin.IJoin = created.join;
    function prepareBand(join: IAutoMovieSolidJoin.IJoin) {
      const blend = AutoMovieEngineSolidBlendChain.of(
        input.name,
        join,
        input.count,
      );
      if (blend === null)
        return { contract: "rails", detail: "a column of the blend has no rail" };
      const blendSurface = AutoMovieEngineSolidChain.surface(blend.chain);
      if (blendSurface === null)
        return {
          contract: "blend surface",
          detail: "the blend chain carries no jets",
        };
      const carried =
        input.kind === "merge" && blend.parameter === "arc"
          ? AutoMovieEngineSolidBlendRail.carry(
              blendSurface,
              blend,
              host.faces,
              partSurface,
            )
          : null;
      const registered = carried?.surface ?? blendSurface;
      const guidedSurface =
        input.interiorGuide === undefined
          ? registered
          : AutoMovieEngineSolidBlendGuide.raise(
              registered,
              blend,
              input.interiorGuide,
            );
      if (guidedSurface === null)
        return {
          contract: "blend surface",
          detail: "the interior guide has no regular rail chord",
        };
      const rows: number = Math.max(input.rows, carried?.minimumRows ?? 0);
      return { blend, blendSurface, carried, guidedSurface, rows };
    }
    let band = prepareBand(join);
    if (band.detail !== undefined) return fail(band.contract, band.detail);
    // The co-normal repair can fold after the original column check. Try the
    // same contact with the lean in its receiving chart. The sampled normals
    // select an improvement while the original join keeps its own admission.
    if (
      input.kind === "merge" &&
      joinInput.parameter?.kind === "arc" &&
      joinInput.parameter.lean === true &&
      band.carried?.minimumRows !== undefined &&
      reverses(band.guidedSurface, band.blend.length, band.rows, input.count)
    ) {
      const projected = AutoMovieEngineSolidJoin.create(
        { ...joinInput, curve: join.curve },
        "outside",
        true,
      );
      if (projected.join !== null) {
        const next = prepareBand(projected.join);
        if (
          next.detail === undefined &&
          !reverses(next.guidedSurface, next.blend.length, next.rows, input.count)
        ) {
          join = projected.join;
          band = next;
        }
      }
    }
    const { blend, blendSurface, carried, guidedSurface, rows } = band;
    // The faces: the part's (new or known) and the blend's.

    /*
     * Reuse the existing face or append the new part in order.
     */
    const part: number =
      selected.type === "index"
        ? selected.index
        : body.faces.push({
            ...selected.face,
            cycles: [],
            inverted: input.kind === "diff",
          }) - 1;

    /*
     * Body index reserved for the next blend face.
     */
    const blendFace: number = body.faces.length;
    const stations: number[] = Array.from(
      { length: rows + 1 },
      (_: unknown, i: number): number => (blend.length * i) / rows,
    );
    body.faces.push({
      surface: guidedSurface,
      stations,
      phases: Array.from(
        { length: input.count },
        (_: unknown, k: number): number => (2 * Math.PI * k) / input.count,
      ),
      cycles: [],
    });

    // The host rail with the crossings between faces, and the part rail.

    /*
     * Host rail including existing cross-face bisection observations.
     */
    const railResult: IAutoMovieResult<IAutoMovieSolidClip.IRailPoint[]> =
      AutoMovieEngineSolidClip.rail(body, join, blend, index, input.count);
    if (!railResult.success)
      return fail(
        "rails",
        `the host rail's crossing between two faces could not be placed: ${railResult.reason}`,
      );
    const rail: IAutoMovieSolidClip.IRailPoint[] = railResult.value;

    /*
     * Existing unique-name mesh owner, registered on first use.
     */
    const partOwner: number = AutoMovieEngineSolidMeshWrite.owner(
      body.mesh,
      partSurface,
    );

    /*
     * One evaluated part-rail vertex for each original column.
     */
    const partVertices: number[] = blend.part.chart.map(
      (c: [number, number]): number =>
        AutoMovieEngineSolidMeshWrite.vertex(
          body.mesh,
          partSurface.jet(c[0], c[1]).p,
          partOwner,
          c[0],
          c[1],
        ),
    );

    /*
     * Original uniform column phase, radians.
     */
    function phase(k: number): number {
      return (2 * Math.PI * k) / input.count;
    }

    // The blend face's two station-end cycles.
    body.faces[blendFace]!.cycles.push(
      {
        kind: "start",
        ...(carried === null ? {} : { exact: carried.start.band }),
        vertices: rail.map(
          (r: IAutoMovieSolidClip.IRailPoint): number => r.vertex,
        ),
        chart: rail.map(
          (r: IAutoMovieSolidClip.IRailPoint): [number, number] => [0, r.phase],
        ),
        neighbours: rail.map(
          (
            r: IAutoMovieSolidClip.IRailPoint,
            k: number,
          ): IAutoMovieSolidCycle.INeighbour => {
            /*
             * Following rail point for this directed neighbour segment.
             */
            const next: IAutoMovieSolidClip.IRailPoint =
              rail[(k + 1) % rail.length]!;

            /*
             * Original common-face choice, including its first-face fallback.
             */
            const face: number =
              r.faces.find((f: number): boolean => next.faces.includes(f)) ??
              (r.faces[0] as number);
            return {
              face,
              from: r.chart.get(face)!,
              to: next.chart.get(face)!,
            };
          },
        ),
      },
      {
        kind: "end",
        ...(carried === null ? {} : { exact: carried.end.band }),
        // Its own copy: a later clip splices vertices into one face's cycle in place, which must not reach the other's.
        vertices: partVertices.slice(),
        chart: partVertices.map((_: number, k: number): [number, number] => [
          blend.length,
          phase(k),
        ]),
        neighbours: partVertices.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
            face: part,
            from: blend.part.chart[k]!,
            to: blend.part.chart[(k + 1) % partVertices.length]!,
          }),
        ),
      },
    );

    // The part face's rail cycle.
    body.faces[part]!.cycles.push({
      kind: blend.part.kind,
      ...(carried === null ? {} : { exact: carried.end.owner }),
      vertices: partVertices,
      chart: blend.part.chart.map((c: [number, number]): [number, number] => [
        c[0],
        c[1],
      ]),
      neighbours: partVertices.map(
        (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
          face: blendFace,
          from: [blend.length, phase(k)],
          to: [
            blend.length,
            phase((k + 1) % partVertices.length) +
              (k + 1 === partVertices.length ? 2 * Math.PI : 0),
          ],
        }),
      ),
    });

    // Every host face the rail runs over.

    /*
     * Existing clipping reason that triggers the returned-failure rollback.
     */
    const clipped: IAutoMovieResult<undefined> = AutoMovieEngineSolidClip.trim(
      body,
      rail,
      blendFace,
      blend.host.kind,
      carried?.start.owner,
    );
    if (!clipped.success) return fail("trim", clipped.reason);
    const published: IAutoMovieSolidBlendChain.IBlend =
      guidedSurface === blendSurface
        ? blend
        : {
            ...blend,
            chain: {
              ...blend.chain,
              solid: { surface: guidedSurface, stations },
            },
          };
    body.blends.push(published);
    return { blend: published, join, diagnostics };
  }

  /**
   * Whether a chart point lies in a face's kept region: on the kept side of
   * every cycle.
   *
   * @param face The face.
   * @param u Its `u`.
   * @param v Its `v`.
   * @returns True when kept.
   */
  export function kept(
    face: IAutoMovieSolidBody.IFace,
    u: number,
    v: number,
  ): boolean {
    return (
      (face.sourceAtlas === undefined ||
        face.sourceAtlas.atlas.kept(face.sourceAtlas.face, u, v)) &&
      face.cycles.every((c: IAutoMovieSolidCycle.ICycle): boolean =>
        AutoMovieEngineSolidCycle.held(c, u, v, face.surface.period),
      )
    );
  }

  /** Compare neighboring analytic normals on the mesh grid and its midpoints. */
  function reverses(
    surface: IAutoMovieSolidSurface,
    length: number,
    rows: number,
    columns: number,
  ): boolean {
    const { cross, dot, unit } = AutoMovieEngineSolidVector;
    const layers: number = 2 * rows;
    const phases: number = 2 * columns;
    let previous: AutoMovieVector3Tuple[] = [];
    // The candidate restores the part-side direction, so check that end first.
    for (let row: number = layers; row >= 0; --row) {
      const current: AutoMovieVector3Tuple[] = [];
      for (let column: number = 0; column < phases; ++column) {
        const jet = surface.jet(
          (length * row) / layers,
          (2 * Math.PI * column) / phases,
        );
        const normal = unit(cross(jet.u, jet.v));
        if (
          normal === null ||
          (column > 0 && !(dot(normal, current[column - 1]!) > 0)) ||
          (row < layers && !(dot(normal, previous[column]!) > 0))
        )
          return true;
        current.push(normal);
      }
      if (!(dot(current[0]!, current[phases - 1]!) > 0)) return true;
      previous = current;
    }
    return false;
  }

  interface IAtlasAcrossResult {
    face: number;
    u: number;
    v: number;
  }

  interface IAtlasBest {
    cycle: IAutoMovieSolidCycle.ICycle;
    foot: IAutoMovieSolidCycle.IFoot;
  }

  /*
   * A surface/grid descriptor before body assembly adds cycles.
   */
}
