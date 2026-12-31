import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieRigForm,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { componentWay } from "./componentWay";

const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
const { prepareRigFormEvaluator } = AutoMovieGeometryModel;

/**
 * Prepare a lazy {@link AutoMoviePhysicsClearanceProof.IShapes} adapter for the
 * links of `bodies` that carry changing {@link IAutoMovieRigForm} solids.
 *
 * Returns `undefined` when no link has a changing form (zero overhead). Unread
 * links build zero solids; each distinct control value read builds once and
 * returns the exact same immutable array reference on repeated reads.
 */
export function prepareFormShapes(
  bodies: readonly ITravelBody[],
  start: number,
  end: number,
  askedLinks?: ReadonlyMap<number, ReadonlySet<number>>,
): AutoMoviePhysicsClearanceProof.IShapes | undefined {
  const bySlot: Map<number, ILinkForms> = new Map();
  const scratch: Float64Array = new Float64Array(1);

  for (const body of bodies) {
    const wantedLinks: ReadonlySet<number> | undefined = askedLinks?.get(body.curves.body);
    const declaredById = new Map(
      body.rig.rig.links.map((link) => [link.id, link] as const),
    );
    const channelCoords = new Map<string, number>();
    for (let c: number = 0; c < body.rig.coordinates.length; ++c) {
      const coord = body.rig.coordinates[c]!;
      if (coord.link < 0) channelCoords.set(coord.of, c);
    }

    for (let linkIndex: number = 0; linkIndex < body.rig.links.length; ++linkIndex) {
      if (wantedLinks !== undefined && !wantedLinks.has(linkIndex)) continue;
      const declared = declaredById.get(body.rig.links[linkIndex]!.id);
      if (!declared?.forms?.length) continue;

      const boundForms: IBoundForm[] = declared.forms.map((form): IBoundForm => {
        const coordIndex: number = channelCoords.get(form.channel) ?? -1;
        return {
          form,
          curve: coordIndex >= 0 ? (body.curves.coordinates[coordIndex] ?? null) : null,
          track: coordIndex >= 0 ? (body.coordinates[coordIndex] ?? null) : null,
          rest: coordIndex >= 0 ? (body.rig.coordinates[coordIndex]?.rest ?? 0) : 0,
        };
      });

      const byChannel = new Map<string, IBoundForm>();
      for (const bound of boundForms) byChannel.set(bound.form.channel, bound);

      const evaluator = prepareRigFormEvaluator(
        declared.solids,
        declared.forms,
      );

      bySlot.set(body.first + linkIndex, {
        forms: boundForms,
        byChannel,
        evaluator,
      });
    }
  }

  if (bySlot.size === 0) return undefined;

  const readBound = (
    bound: IBoundForm,
    second: number,
    side: AutoMovieCompilerSide,
  ): number => {
    if (bound.curve === null) return bound.rest;
    readStagedCurve(
      bound.curve,
      second,
      side,
      scratch,
      null,
      0,
    );
    return scratch[0]!;
  };

  return {
    solids(link: number, at: Float64Array): readonly IAutoMovieRigSolid[] | null {
      const entry = bySlot.get(link);
      if (entry === undefined) return null;
      const second: number = at[0]!;
      const side: AutoMovieCompilerSide =
        start < end && second >= end ? "left" : "right";
      return entry.evaluator((channelId: string): number => {
        const bound = entry.byChannel.get(channelId);
        return bound === undefined ? 0 : readBound(bound, second, side);
      });
    },

    change(link: number, from: Float64Array, to: Float64Array): number {
      const entry = bySlot.get(link);
      if (entry === undefined) return 0;
      const t0: number = from[0]!;
      const t1: number = to[0]!;
      if (t1 > t0) {
        // Positive time span continues below.
      } else {
        return 0;
      }
      let worst: number = 0;
      for (const bound of entry.forms) {
        if (bound.track === null) continue;
        const variation: number = scalarTrackWay(bound.track, t0, t1);
        if (variation > 0) {
          const v0: number = readBound(bound, t0, "right");
          const travel: number = AutoMovieGeometryModel.boundRigFormChange(
            bound.form,
            v0 - variation,
            v0 + variation,
            variation,
          );
          if (travel > worst) worst = travel;
        }
      }
      return worst;
    },
  };
}

interface IBoundForm {
  readonly form: IAutoMovieRigForm;
  readonly curve: IAutoMovieStagedCurve | null;
  readonly track: ICurveTrack | null;
  readonly rest: number;
}

interface ILinkForms {
  readonly forms: readonly IBoundForm[];
  readonly byChannel: ReadonlyMap<string, IBoundForm>;
  readonly evaluator: (readChannel: (id: string) => number) => readonly IAutoMovieRigSolid[];
}

/** Exact conservative total variation of scalar component 0 of `track` over `[from, to]`. */
function scalarTrackWay(
  track: ICurveTrack,
  from: number,
  to: number,
): number {
  const { knots, stretches, ways } = track;
  const count: number = stretches.length;
  if (count === 0 || to <= knots[0]! || from >= knots[count]!) return 0;
  const clampedFrom: number = from < knots[0]! ? knots[0]! : from;
  const clampedTo: number = to > knots[count]! ? knots[count]! : to;
  if (clampedTo <= clampedFrom) return 0;

  let lo: number = 0;
  let hi: number = count - 1;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (knots[mid]! <= clampedFrom) lo = mid;
    else hi = mid - 1;
  }

  let total: number = 0;
  for (let i: number = lo; i < count; ++i) {
    const k0: number = knots[i]!;
    if (k0 >= clampedTo) break;
    const k1: number = knots[i + 1]!;
    if (clampedFrom <= k0 && clampedTo >= k1) {
      total += ways[0]![i]!;
    } else {
      const stretch = stretches[i]!;
      const a: number = clampedFrom > k0 ? clampedFrom - k0 : 0;
      const b: number = clampedTo < k1 ? clampedTo - k0 : stretch.seconds;
      total += componentWay(stretch.coefficients, 0, a, b);
    }
  }
  return total;
}
