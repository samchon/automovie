import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import { addScaled, normalize, subtract } from "../vectors/vector3";
import type { IHeldSheetSurface } from "./IHeldSheetSurface";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetChain } from "./ISheetChain";
import type { ISheetForm } from "./ISheetForm";
import type { ISheetLevels } from "./ISheetLevels";
import type { ISheetNet } from "./ISheetNet";
import type { ISheetSnap } from "./ISheetSnap";
import { clampSheetLines } from "./clampSheetLines";
import { clipToSheetCells } from "./clipToSheetCells";
import { coordinateReach } from "./coordinateReach";
import { createSheetNet } from "./createSheetNet";
import { flatOf } from "./flatOf";
import { prepareHeldPoints } from "./prepareHeldPoints";
import { insertOnRows } from "./insertOnRows";
import { insertSheetPoint } from "./insertSheetPoint";
import { joinSheets } from "./joinSheets";
import { layFlatSheet } from "./layFlatSheet";
import { measureSheetDiameter } from "./measureSheetDiameter";
import { readHoldOutline } from "./readHoldOutline";
import { readSheetLevels } from "./readSheetLevels";
import { sizeSheetRows } from "./sizeSheetRows";
import { traceSheetLine } from "./traceSheetLine";

/**
 * Widths of the clamp of a line in the side of the largest form. The sheet leaves the hold one such
 * width off the line, which displaces its free part.
 *
 * For a strip that hangs from a level line and is at least 100 widths deep, the displacement stays
 * below 11 widths if the strip leaves the line downward, level or at most 30 degrees upward. It stays
 * below one width at any angle if the strip is no deeper than its bending length. A deeper strip that
 * leaves the line more steeply upward has no bound. 11 widths are 0.0042% of the side. Physics chooses
 * its cells for an error of 0.5% of the side, and they leave 0.0044% of it, so a wider clamp would not
 * fit.
 */
const CLAMPS_PER_SIDE = 262144;

/**
 * Lay flat sheet forms as `laySheetSurface` does, with the mesh on their straight holds, and list the
 * points that each hold fixes.
 *
 * On a flat form a hold across the whole outline along a thread gets a row or a column of the mesh.
 * Any other straight hold bends the mesh where it runs: nearby points move onto it, and the triangles
 * it still crosses are divided. So a hold that ends inside the sheet refines nothing past its ends.
 * Each line then gets a narrow row of triangles that are held whole, so that the sheet keeps its slope
 * at the line and bends from it.
 *
 * A hold that is a point or covers an area, on any form, holds the corners of the triangles it
 * touches, as `heldPoints` lists them. Its bend starts up to a cell away from it. On joined forms a
 * line within their thickness of a hem or a seam lies on it, as corners weld within that thickness.
 *
 * @param forms Flat sheet forms in a shared 3D frame.
 * @param cell Maximum target cell edge length, metres. On a flat form a point that moves onto a line
 *   can stretch a cell by a quarter.
 * @param holds Corners of each holding convex shape around once, in the same frame. Where holds meet,
 *   the earlier one keeps the shared edges.
 * @param mode In `"diameter"` mode, `cell` targets the longest triangle edge in metres. Compare
 *   the returned `diameter` with `cell` after laying. Without this mode the spacing is an estimate.
 * @returns `null` for empty or unjoinable forms, or `"capacity"` if a diameter request exceeds
 *   the resolution of the grid indices or coordinates.
 */
export function layHeldSheet(
  forms: readonly ISheetForm[],
  cell: number,
  holds: readonly (readonly IAutoMovieVector3[])[],
): IHeldSheetSurface | null;
export function layHeldSheet(
  forms: readonly ISheetForm[],
  cell: number,
  holds: readonly (readonly IAutoMovieVector3[])[],
  mode: "diameter" | undefined,
): IHeldSheetSurface | "capacity" | null;
export function layHeldSheet(
  forms: readonly ISheetForm[],
  cell: number,
  holds: readonly (readonly IAutoMovieVector3[])[],
  mode?: "diameter",
): IHeldSheetSurface | "capacity" | null {
  if (forms.length === 0) return null;
  const bent: boolean = forms.length > 1;
  const rounding: number = nestedCoordinateRounding(
    coordinateReach([
      ...holds.flat(),
      ...forms.flatMap(
        ({
          origin,
          along,
          across,
          outline,
        }: ISheetForm): readonly IAutoMovieVector3[] =>
          outline.map(
            ({ x, z }: IAutoMovieVector3): IAutoMovieVector3 =>
              addScaled(addScaled(origin, along, x), across, z),
          ),
      ),
    ]),
  );
  // The clamp also has to stay well above the rounding of the coordinates. That makes it wider than its
  // share of the side once the coordinates exceed about 500,000 sides.
  const gap: number = Math.max(
    Math.sqrt(Math.max(...forms.map(({ area }: ISheetForm): number => area))) /
      CLAMPS_PER_SIDE,
    1024 * rounding,
  );
  // A line takes any point nearer than this, so what it leaves beside it is wider than its clamp.
  const inner: number = 4 * gap;
  const outlines: readonly (readonly (readonly IAutoMovieVector3[])[])[] =
    holds.map(
      (
        hold: readonly IAutoMovieVector3[],
      ): readonly (readonly IAutoMovieVector3[])[] =>
        forms.map((form: ISheetForm): readonly IAutoMovieVector3[] =>
          readHoldOutline(form, hold, bent, inner, rounding),
        ),
    );
  const bounded: boolean = mode === "diameter";
  const lines = outlines.flat().filter(isLine);
  // Clamping can move each end of a mesh edge by a gap. A clamp
  // without room for a double row holds the adjacent cell instead.
  const longest: number = bounded && lines.length > 0 && cell > 2 * gap
    ? cell - 2 * gap
    : cell;
  if (bounded && longest <= rounding) return "capacity";
  const snap: ISheetSnap = {
    inner,
    rim: bent
      ? Math.max(inner, ...forms.map(({ thickness }: ISheetForm): number => thickness))
      : inner,
    longest: bent || bounded ? longest : Infinity,
    rounding,
  };
  let surface: ILaidSheetSurface | null;
  if (bent) {
    if (bounded) {
      // A triangle covers at most half the square of its diameter. On a
      // narrow panel the rim alone may need more edge slots than that implies.
      let indices: number = 0;
      for (const { area, outline } of forms) {
        let rim: number = 0;
        for (const [i, a] of outline.entries()) {
          const b = outline[(i + 1) % outline.length]!;
          rim += Math.ceil(hypotBinary64(a.x - b.x, a.z - b.z) / longest);
        }
        indices += Math.max(rim, 6 * (area / longest) / longest);
        if (indices > 0xffffffff) return "capacity";
      }
    }
    surface = joinSheets(forms, longest);
  } else {
    const form: ISheetForm = forms[0]!;
    const pitch: number = bounded ? longest / Math.SQRT2 : cell;
    let levels: ISheetLevels | null = readSheetLevels(form, lines, inner);
    if (bounded) levels = sizeSheetRows(form, pitch, levels);
    if (levels === null) return "capacity";
    surface = layFlatSheet(form, pitch, levels);
  }
  if (surface === null) return null;
  if (lines.length === 0)
    return finish({
      ...surface,
      held: holds.map(prepareHeldPoints(surface, holds.length > 1).held),
    });

  const mesh: ISheetNet = createSheetNet(surface);
  const fixed: Set<number> = new Set();
  const chains: (ISheetChain & { readonly hold: number; readonly row: number[] })[] = [];
  /** The mesh, whose earlier lines take in the points at which a later one divides them. */
  const net: ISheetNet = {
    ...mesh,
    splitEdge: (a: number, b: number, place: IAutoMovieVector3): number => {
      const made: number = mesh.splitEdge(a, b, place);
      insertOnRows(
        chains.map(({ row }): number[] => row),
        a,
        b,
        made,
      );
      return made;
    },
  };
  for (const [hold, parts] of outlines.entries())
    for (const [piece, outline] of parts.entries()) {
      if (!isLine(outline)) continue;
      const form: ISheetForm = forms[piece]!;
      const row: readonly number[] | null = follow(piece, form, outline);
      if (row !== null) chains.push({ hold, piece, form, row: [...row] });
    }
  const rows: readonly (readonly number[])[] = clampSheetLines(mesh, chains, gap);
  const laid: ILaidSheetSurface = {
    points: net.points,
    pieces: surface.pieces.map(
      ({ form }: ILaidSheetPiece, piece: number): ILaidSheetPiece => ({
        form,
        triangles: Uint32Array.from(
          net.cells.flatMap((own: ISheetNet.ICell): readonly number[] =>
            own.piece === piece ? own.corners : [],
          ),
        ),
      }),
    ),
  };
  const reader = prepareHeldPoints(laid, holds.length > 1);
  return finish({
    ...laid,
    held: holds.map(
      (shape: readonly IAutoMovieVector3[], hold: number): readonly number[] => {
        const own: readonly (readonly number[])[] = rows.filter(
          (_: readonly number[], index: number): boolean =>
            chains[index]!.hold === hold,
        );
        if (own.length === 0) return reader.held(shape);
        // A shape that is a point on a form beside its line only ends there.
        const areas: readonly (readonly number[])[] = laid.pieces.flatMap(
          (
            piece: ILaidSheetPiece,
            index: number,
          ): readonly (readonly number[])[] =>
            outlines[hold]![index]!.length > 2
              ? [[...reader.touch(piece, shape, rounding)]]
              : [],
        );
        return [...new Set([...own, ...areas].flat())].sort(
          (a: number, b: number): number => a - b,
        );
      },
    ),
  });

  function finish(result: IHeldSheetSurface): IHeldSheetSurface | "capacity" {
    if (!bounded) return result;
    const diameter: number = measureSheetDiameter(result, cell);
    // A collapsed grid or overflowing length cannot certify a mesh.
    return diameter > 0 && diameter < Infinity ? { ...result, diameter } : "capacity";
  }

  /** Put a line on the mesh of a piece, or answer `null` when it only grazes the piece. */
  function follow(
    piece: number,
    form: ISheetForm,
    ends: readonly [IAutoMovieVector3, IAutoMovieVector3],
  ): readonly number[] | null {
    // Joined corners are welded, so a hem on the forms can lie beside the one of the mesh.
    for (const room of bent ? [snap.rim] : [rounding, snap.rim]) {
      const part = clipToSheetCells(net, piece, form, ends, room);
      if (part === null) continue;
      const start: number | null = insertSheetPoint(net, piece, form, part[0], fixed, snap);
      if (start === null) continue;
      fixed.add(start);
      const end: number | null = insertSheetPoint(net, piece, form, part[1], fixed, snap);
      if (end === null || end === start) continue;
      const from: IAutoMovieVector3 = flatOf(form, net.points[start]!);
      return traceSheetLine(
        net,
        {
          piece,
          form,
          from,
          way: normalize(subtract(flatOf(form, net.points[end]!), from)),
          ends: [start, end],
        },
        fixed,
        snap,
      );
    }
    return null;
  }
}

function isLine(
  outline: readonly IAutoMovieVector3[],
): outline is readonly [IAutoMovieVector3, IAutoMovieVector3] {
  return outline.length === 2;
}
