import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import { withGeometryWarnings } from "../geometry-result/withGeometryWarnings";
import type { ISolidBodyMergeAtlasBest } from "./ISolidBodyMergeAtlasBest";
import { solidBodyMergeKept } from "./solidBodyMergeKept";

type ISolidCyclePrepared = AutoMovieGeometrySolidCycleOperations.ISolidCyclePrepared;
const prepareSolidCycleChart = AutoMovieGeometrySolidCycleOperations.prepareSolidCycleChart;
const solidCycleCopy = AutoMovieGeometrySolidCycleOperations.solidCycleCopy;
const solidCycleFoot = AutoMovieGeometrySolidCycleOperations.solidCycleFoot;
const solidCycleHeld = AutoMovieGeometrySolidCycleOperations.solidCycleHeld;
const solidCyclePiece = AutoMovieGeometrySolidCycleOperations.solidCyclePiece;

export function solidBodyMergeAtlas(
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
  const back: Map<number, number> = new Map();
  index.forEach((k: number, i: number): void => {
    back.set(k, i);
  });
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
      cycles: body.faces[k]!.cycles.map(solidCycleCopy),
    }),
  );

  /*
   * Read one captured face without consulting later body edits.
   */
  function face(i: number): IAutoMovieSolidBody.IFace {
    return frozen[i]!;
  }
  const preparedFaces: (readonly ISolidCyclePrepared[] | undefined)[] =
    new Array<readonly ISolidCyclePrepared[] | undefined>(frozen.length);
  function preparedOf(i: number): readonly ISolidCyclePrepared[] {
    let prepared: readonly ISolidCyclePrepared[] | undefined = preparedFaces[i];
    if (prepared === undefined) {
      const f: IAutoMovieSolidBody.IFace = frozen[i]!;
      prepared = f.cycles.map(
        (c: IAutoMovieSolidCycle.ICycle): ISolidCyclePrepared =>
          prepareSolidCycleChart(c, f.surface.period),
      );
      preparedFaces[i] = prepared;
    }
    return prepared;
  }
  return {
    index,
    atlas: {
      name: body.name,
      // A cut's wall stands in the body the other way out: outside it is the cutter's own inside.
      faces: index.map((k: number): IAutoMovieSolidSurface => {
        const { surface, inverted }: IAutoMovieSolidBody.IFace =
          body.faces[k]!;
        if (inverted !== true) return surface;
        return {
          ...surface,
          orientation: surface.orientation === 1 ? -1 : 1,
        };
      }),
      kept: (
        i: number,
        u: number,
        v: number,
      ): ReturnType<IAutoMovieSolidAtlas["kept"]> =>
        solidBodyMergeKept(face(i), u, v, preparedOf(i)),
      across: (i, u, v) => {
        let warnings: IAutoMovieGeometryError[] | undefined;
        function finish(
          last: ReturnType<IAutoMovieSolidAtlas["across"]>,
        ): ReturnType<IAutoMovieSolidAtlas["across"]> {
          return withGeometryWarnings(warnings, last);
        }

        /*
         * Captured face whose rejected cycles may supply a neighbour.
         */
        const f: IAutoMovieSolidBody.IFace = face(i);
        const original: IAutoMovieSolidBody.IFace["sourceAtlas"] =
          f.sourceAtlas;
        const originalKept = original?.atlas.kept(original.face, u, v);
        if (originalKept !== undefined && !originalKept.success)
          return originalKept;
        if (originalKept?.warnings !== undefined)
          warnings = [...originalKept.warnings];
        if (original !== undefined && originalKept?.value === false) {
          const crossing = original.atlas.across(original.face, u, v);
          if (!crossing.success || crossing.value === null) return finish(crossing);
          const next = crossing.value;
          const target: number | undefined = back.get(
            original.offset + next.face,
          );
          return finish({
            ...crossing,
            value: target === undefined ? null : { face: target, u: next.u, v: next.v },
          });
        }

        /*
         * Nearest violated-cycle chart foot encountered so far.
         */
        let best: ISolidBodyMergeAtlasBest | null = null;
        const preparedCycles: readonly ISolidCyclePrepared[] = preparedOf(i);
        for (let k: number = 0; k < f.cycles.length; k++) {
          const c: IAutoMovieSolidCycle.ICycle = f.cycles[k]!;
          const held = solidCycleHeld(
            c,
            u,
            v,
            f.surface.period,
            preparedCycles[k],
          );
          if (!held.success) return finish(held);
          if (held.warnings !== undefined) (warnings ??= []).push(...held.warnings);
          if (held.value) continue;

          /** The intact owner's projection, or the polygon's chart foot. */
          const owner: IAutoMovieSolidCycle.IExact | undefined =
            c.segments === undefined && c.exact?.count === c.chart.length
              ? c.exact
              : undefined;
          const projected = owner?.foot?.(u, v);
          if (projected !== undefined && !projected.success) return finish(projected);
          if (projected?.warnings !== undefined)
            (warnings ??= []).push(...projected.warnings);
          const foot: IAutoMovieSolidCycle.IFoot =
            projected?.value ?? solidCycleFoot(c, u, v, f.surface.period);
          if (best === null || foot.distance < best.foot.distance)
            best = { cycle: c, foot };
        }
        if (best === null) return finish({ success: true, value: null });

        /*
         * Neighbour paired with the chosen boundary segment.
         */
        const n: IAutoMovieSolidCycle.INeighbour =
          best.cycle.neighbours[best.foot.segment]!;

        /*
         * Included neighbour index, absent at an open or excluded face.
         */
        const to: number | undefined = back.get(n.face);
        if (to === undefined) return finish({ success: true, value: null });

        // A segment of a boundary one owner supplies to both faces maps the point by that owner's correspondence, between vertices
        // as well as at them (`AutoMovieGeometrySolidCycle.piece`), so the point reached lies on the same physical boundary point as the
        // foot; a segment a clip made maps by its chord's share.
        const exact: IAutoMovieSolidCycle.IExact | null =
          solidCyclePiece(best.cycle, best.foot.segment)
            ?.exact ?? null;
        if (exact !== null) {
          const crossing = exact.across(u, v, best.foot, n);
          if (!crossing.success) return finish(crossing);
          return finish({ ...crossing, value: { face: to, ...crossing.value } });
        }

        /*
         * Affine foot share reused in the adjacent chart.
         */
        const s: number = best.foot.share;
        return finish({
          success: true,
          value: {
            face: to,
            u: n.from[0] + s * (n.to[0] - n.from[0]),
            v: n.from[1] + s * (n.to[1] - n.from[1]),
          },
        });
      },
    },
  };
}
