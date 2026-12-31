import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePalette } from "../../../../templates/props/AutoMovieArchetypePalette";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { outlineForm } from "../detail-forms/outlineForm";
import { circleOutline } from "../device-parts/circleOutline";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { PALETTE_FORMS } from "../handheld-accessories/PALETTE_FORMS";
import { PALETTE_SIZES } from "../handheld-accessories/PALETTE_SIZES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Hollow for the fingers between the oval's ends on a painter's palette. */
const HOLLOW = [
  [-0.97, 0.12],
  [-0.86, 0.2],
  [-0.72, 0.3],
  [-0.6, 0.44],
  [-0.52, 0.62],
  [-0.46, 0.8],
] as const;

/** A flat board held by one edge: a holed painter's palette or a pinched cloth or ribbon. */
export function declarePalettePart(
  params: AutoMovieArchetypePalette.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypePalette.Kind = params.kind ?? "palette";
  const form = { ...PALETTE_FORMS[kind], ...params.form };
  const ref = PALETTE_SIZES[kind];
  const { size, kg } = ownSizes(
    {
      width: ref.width,
      depth: ref.depth,
      thickness: ref.thickness,
      held: ref.held,
      inset: ref.inset,
      holdLength: ref.holdLength,
      mass: ref.mass,
    },
    params,
    [form.hole ? params.thumbHole : undefined, params.form],
  );
  const { width, depth, thickness, held, inset, holdLength } = size;
  const matter: IObjectPart.Matter = form.material === "fabric" ? "fabric" : "wood";
  const color: string = params.color ?? form.color;
  const halfW: Measure = times(0.5, width);
  const halfD: Measure = times(0.5, depth);
  const halfT: Measure = times(0.5, thickness);
  const holdX: Measure = less(inset, halfW);
  const grip: IObjectPart.Point = [holdX, times(-1, halfT), 0];
  const thumbHole: Measure = params.thumbHole ?? ref.thumbHole ?? 0.025;
  const holeR: Measure = times(0.5, thumbHole);

  const board: IObjectPart.IPiece = form.hole
    ? {
        shape: {
          type: "extrusion",
          outer: rectangleOutline<string>(width, depth),
          depth: thickness,
          holes: [circleOutline<string>(holeR, { x: holdX, y: 0 })],
        },
        matter,
        color,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        drawing: outlineForm<string>(
          [
            { center: { x: 0, y: 0 }, radii: { x: halfW, y: halfD }, from: -112.5, to: 180 },
            ...HOLLOW.map(([across, down]) => ({
              x: times(across, halfW),
              y: plus(times(scaled<never>(-1, down), halfD), times(difference<never>(down, 1), holeR)),
            })),
          ],
          thickness,
          [
            [0, 0.99],
            [0.25, 1],
            [0.75, 1],
            [1, 0.99],
          ],
          [[{ center: { x: holdX, y: 0 }, radii: { x: holeR, y: holeR }, from: 0, to: 360 }]],
        ),
      }
    : {
        ...boxPiece([width, thickness, depth], { matter, color }),
        drawing: APPARATUS_DRESSES.sheetY,
        at: grip,
        mount: grip,
        ...(params.sheet === undefined ? {} : {
          yields: { type: "sheet", along: "x", ...params.sheet },
        }),
      };

  return declareObjectPart({
    kg,
    pieces: { board },
    sites: {
      grip: {
        at: grip,
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "span", length: holdLength, radius: halfT },
        matter,
      },
      face: {
        at: [times(0.5, held), halfT, 0],
        surface: { type: "rectangle", width: less(width, held), depth },
        matter,
      },
    },
  });
}
