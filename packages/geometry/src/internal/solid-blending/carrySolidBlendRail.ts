import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidBlendChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { carrySurfaceConstructionSplitEdge } from "../construction-split/carrySurfaceConstructionSplitEdge";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { BlendRailRibbonReader } from "./BlendRailRibbonReader";
import type { BlendRailRibbonReader1 } from "./BlendRailRibbonReader1";
import { CARRY_SOLID_BLEND_RAIL_EDGE_SHARE } from "./CARRY_SOLID_BLEND_RAIL_EDGE_SHARE";
import { CARRY_SOLID_BLEND_RAIL_REPAIR_ROWS } from "./CARRY_SOLID_BLEND_RAIL_REPAIR_ROWS";
import type { ISolidBlendCarriedRail } from "./ISolidBlendCarriedRail";
import { carrySolidBlendRailDirection } from "./carrySolidBlendRailDirection";
import { carrySolidBlendRailInside } from "./carrySolidBlendRailInside";
import { carrySolidBlendRailOn } from "./carrySolidBlendRailOn";
import { carrySolidBlendRailOn1 } from "./carrySolidBlendRailOn1";
import { carrySolidBlendRailRepair } from "./carrySolidBlendRailRepair";
import { carrySolidBlendRailRibbon } from "./carrySolidBlendRailRibbon";
import { carrySolidBlendRailRibbon1 } from "./carrySolidBlendRailRibbon1";
import { carrySolidBlendRailSeam } from "./carrySolidBlendRailSeam";
import { carrySolidBlendRailSplice } from "./carrySolidBlendRailSplice";
import { carrySolidBlendRailSplice1 } from "./carrySolidBlendRailSplice1";
import { carrySolidBlendRailTransverse } from "./carrySolidBlendRailTransverse";
import { prepareBlendRailChart } from "./prepareBlendRailChart";

/**
 * Evaluate both registered curves on their owning surfaces. Where the kept
 * chart has room for a continuation, carry the owner's complete two-jet
 * across the seam. The middle of the strip retains its original ribbons. A
 * rail across multiple faces continues to use the atlas clipping path.
 */
export function carrySolidBlendRail(
  strip: IAutoMovieSolidSurface,
  blend: IAutoMovieSolidBlendChain.IBlend,
  host: readonly IAutoMovieSolidSurface[],
  part: IAutoMovieSolidSurface,
): IAutoMovieResult<ISolidBlendCarriedRail | null, IAutoMovieGeometryError, null> {
  const faces: readonly number[] | undefined = blend.host.faces;
  if (faces === undefined || faces.length === 0)
    return { success: true, value: null };
  const first: number = faces[0]!;
  if (!faces.every((face: number): boolean => face === first))
    return { success: true, value: null };
  const parent: IAutoMovieSolidSurface = host[first]!;
  const from = prepareBlendRailChart(blend.host.chart, parent.period);
  const to = prepareBlendRailChart(blend.part.chart, part.period);
  if (
    parent.period === undefined ||
    part.period === undefined ||
    !carrySolidBlendRailInside(parent, from.u.bounds) ||
    !carrySolidBlendRailInside(part, to.u.bounds)
  )
    return { success: true, value: null };

  const length: number = blend.length;
  const carried: IAutoMovieSolidSurface =
    carrySurfaceConstructionSplitEdge(
      strip,
      length,
      (c: number) => carrySolidBlendRailOn(part, to.at(c)),
      (c: number) => carrySolidBlendRailOn(parent, from.at(c)),
      (c: number) => carrySolidBlendRailOn1(part, to.at(c)),
      (c: number) => carrySolidBlendRailOn1(parent, from.at(c)),
    );
  const readParent1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(parent);
  const readPart1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(part);
  const firstJets: ISolidSurfaceJet1[] = [];
  const lastJets: ISolidSurfaceJet1[] = [];
  const widths: number[] = [];
  for (const [k, p] of blend.host.chart.entries()) {
    const first: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readParent1 !== undefined
      ? readParent1(p[0], p[1])
      : parent.jet(p[0], p[1]);
    if (!first.success) return first;
    const partPt: readonly [number, number] = blend.part.chart[k]!;
    const last: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readPart1 !== undefined
      ? readPart1(partPt[0], partPt[1])
      : part.jet(partPt[0], partPt[1]);
    if (!last.success) return last;
    const a: ISolidSurfaceJet1 = first.value;
    const b: ISolidSurfaceJet1 = last.value;
    firstJets.push(a);
    lastJets.push(b);
    widths.push(Vector.norm(Vector.sub(a.p, b.p)));
  }
  const left = carrySolidBlendRailDirection(blend.across, firstJets, widths);
  const right = carrySolidBlendRailDirection(
    blend.partAcross,
    lastJets,
    widths,
  );
  const count: number = blend.part.chart.length;
  const startSign: number = -strip.orientation * parent.orientation;
  const endSign: number = strip.orientation * part.orientation;
  const startRegular: boolean =
    left === null ||
      carrySolidBlendRailTransverse(from, left, startSign, count);
  const endRegular: boolean =
    right === null || carrySolidBlendRailTransverse(to, right, endSign, count);
  const folded: boolean = !startRegular || !endRegular;
  const repair = folded
    ? carrySolidBlendRailRepair(
        strip,
        length,
        parent,
        part,
        from,
        to,
        widths,
        startSign,
        endSign,
      )
    : { success: true as const, value: null };
  if (!repair.success) return repair;
  const repaired = repair.value;
  const a: BlendRailRibbonReader | null =
    left === null || !startRegular || repaired !== null
      ? null
      : carrySolidBlendRailRibbon(
          parent,
          from,
          left,
          CARRY_SOLID_BLEND_RAIL_EDGE_SHARE,
        );
  const b: BlendRailRibbonReader | null =
    right === null || !endRegular || repaired !== null
      ? null
      : carrySolidBlendRailRibbon(
          part,
          to,
          right,
          CARRY_SOLID_BLEND_RAIL_EDGE_SHARE,
        );
  const a1: BlendRailRibbonReader1 | null =
    a === null || left === null
      ? null
      : carrySolidBlendRailRibbon1(
          parent,
          from,
          left,
          CARRY_SOLID_BLEND_RAIL_EDGE_SHARE,
        );
  const b1: BlendRailRibbonReader1 | null =
    b === null || right === null
      ? null
      : carrySolidBlendRailRibbon1(
          part,
          to,
          right,
          CARRY_SOLID_BLEND_RAIL_EDGE_SHARE,
        );
  let surface: IAutoMovieSolidSurface;
  if (repaired !== null) {
    surface = repaired;
  } else if (a === null && b === null) {
    surface = carried;
  } else {
    const readCarried1:
      | ((
          u: number,
          v: number,
        ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
      | undefined = solidSurfaceJet1.get(carried);
    surface = {
      ...carried,
      jet: (u: number, c: number) => {
        const s: number = u / length;
        if (s >= 0 && s < CARRY_SOLID_BLEND_RAIL_EDGE_SHARE && a !== null)
          return carrySolidBlendRailSplice(carried, a, u, c, s, 1, length);
        if (s <= 1 && s > 1 - CARRY_SOLID_BLEND_RAIL_EDGE_SHARE && b !== null)
          return carrySolidBlendRailSplice(carried, b, u, c, 1 - s, -1, length);
        return carried.jet(u, c);
      },
    };
    solidSurfaceJet1.set(
      surface,
      (
        u: number,
        c: number,
      ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
        const s: number = u / length;
        if (s >= 0 && s < CARRY_SOLID_BLEND_RAIL_EDGE_SHARE && a1 !== null)
          return carrySolidBlendRailSplice1(carried, a1, u, c, s, 1, length);
        if (s <= 1 && s > 1 - CARRY_SOLID_BLEND_RAIL_EDGE_SHARE && b1 !== null)
          return carrySolidBlendRailSplice1(
            carried,
            b1,
            u,
            c,
            1 - s,
            -1,
            length,
          );
        return readCarried1 !== undefined
          ? readCarried1(u, c)
          : carried.jet(u, c);
      },
    );
  }
  return { success: true, value: {
    surface,
    start: carrySolidBlendRailSeam(from, parent.period, 0, count),
    end: carrySolidBlendRailSeam(to, part.period, length, count),
    ...(repaired === null ? {} : { minimumRows: CARRY_SOLID_BLEND_RAIL_REPAIR_ROWS }),
  } };
}
