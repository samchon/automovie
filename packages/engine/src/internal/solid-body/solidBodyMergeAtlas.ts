import type { IAutoMovieSolidAtlas, IAutoMovieSolidBody, IAutoMovieSolidCycle, IAutoMovieSolidSurface } from "@automovie/interface";

import { solidCycleCopy } from "../solid-cycle/solidCycleCopy";
import { solidCycleFoot } from "../solid-cycle/solidCycleFoot";
import { solidCycleHeld } from "../solid-cycle/solidCycleHeld";
import { solidCyclePiece } from "../solid-cycle/solidCyclePiece";
import type { ISolidBodyMergeAtlasAcrossResult } from "./ISolidBodyMergeAtlasAcrossResult";
import type { ISolidBodyMergeAtlasBest } from "./ISolidBodyMergeAtlasBest";
import { solidBodyMergeKept } from "./solidBodyMergeKept";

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
      cycles: body.faces[k]!.cycles.map(solidCycleCopy),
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
      kept: (i: number, u: number, v: number): boolean => solidBodyMergeKept(face(i), u, v),
      across: (
        i: number,
        u: number,
        v: number,
      ): ISolidBodyMergeAtlasAcrossResult | null => {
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
        let best: ISolidBodyMergeAtlasBest | null = null;
        for (const c of f.cycles) {
          if (solidCycleHeld(c, u, v, f.surface.period))
            continue;

          /** The intact owner's projection, or the polygon's chart foot. */
          const project: IAutoMovieSolidCycle.IExact["foot"] =
            c.segments === undefined && c.exact?.count === c.chart.length
              ? c.exact.foot
              : undefined;
          const foot: IAutoMovieSolidCycle.IFoot =
            project?.(u, v) ??
            solidCycleFoot(c, u, v, f.surface.period);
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
          solidCyclePiece(best.cycle, best.foot.segment)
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
