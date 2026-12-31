import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FOLDING_KNIFE_SIZE } from "../hand-tool-geometry/FOLDING_KNIFE_SIZE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;
type Detail = Readonly<Record<keyof AutoMovieArchetypeFoldingKnife.IDetail, Measure>>;
type Sizes = Readonly<
  Record<Exclude<keyof AutoMovieArchetypeFoldingKnife.ISize, "mass">, Measure>
>;

/** The turn at which the blade is open and its lock takes, degrees. */
const OPEN: number = 180;

/** How far the thumb presses the stud down, of its radius; an estimate. */
const PRESS: number = 0.5;

/** A folding knife along `+Z` from its butt, the shut blade in the slot that opens up. */
export function declareFoldingKnifePart(
  params: AutoMovieArchetypeFoldingKnife.IPartParams,
  outline: AutoMovieArchetypeFoldingKnife.IShape,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    FOLDING_KNIFE_SIZE as Readonly<Record<keyof AutoMovieArchetypeFoldingKnife.ISize, number>>,
    params,
    [
      params.bladeWidth,
      params.slot,
      params.pinRadius,
      params.spacerHeight,
      params.studStand,
      params.scales,
    ],
  );
  const { blade, handle, width, thickness, bladeThickness, setback, stud, studRadius } = size;
  const detail: Detail = {
    bladeWidth: params.bladeWidth ?? scaled<string>(0.7, width),
    slot: params.slot ?? scaled<string>(1.2, bladeThickness),
    pinRadius: params.pinRadius ?? scaled<string>(0.1, width),
    spacerHeight: params.spacerHeight ?? scaled<string>(0.12, width),
    edgeThickness: params.edgeThickness ?? scaled<string>(0.04, bladeThickness),
    ricasso: params.ricasso ?? scaled<string>(0.12, blade),
    pointLength: params.pointLength ?? scaled<string>(0.35, blade),
    studStand: params.studStand ?? scaled<string>(0.15, thickness),
  };
  const pivot: Measure = difference<string>(handle, setback);
  const spine: Measure = scaled<string>(0.5, detail.bladeWidth);
  const place: IObjectPart.Point = [0, spine, difference<string>(pivot, stud)];
  const body = fitHandle(
    params.scales,
    { at: [0, 0, pivot], turn: OBJECT_TURNS.Y_TO_NEG_Z },
    handleOf(size, detail, pivot),
  );
  return declareObjectPart({
    kg,
    pieces: {
      blade: {
        // Its `+Y` runs from the pivot to the point and its `+Z` to the spine.
        ...boxPiece([bladeThickness, blade, detail.bladeWidth], {
          matter: "steel",
          on: "blade",
          at: [0, 0, difference<string>(pivot, scaled<string>(0.5, blade))],
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
        }),
        drawing: bladeOf(size, detail, { ...outline, ...params.shape }),
      },
      pin: rodPiece(detail.pinRadius, thickness, {
        matter: "steel",
        at: [0, 0, pivot],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      stud: rodPiece(studRadius, sum<string>(thickness, scaled<string>(2, detail.studStand)), {
        matter: "steel",
        on: "stud",
        at: place,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      ...body.pieces,
    },
    components: body.components,
    moves: {
      blade: {
        type: "hinge",
        range: [0, OPEN],
        at: [0, 0, pivot],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      stud: {
        type: "slide",
        range: [0, scaled<string>(PRESS, studRadius)],
        at: place,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        on: "blade",
      },
    },
    sites: {
      tip: {
        on: "blade",
        at: [0, 0, difference<string>(pivot, blade)],
        surface: { type: "point" },
        matter: "steel",
      },
      studPush: {
        on: "stud",
        at: [0, sum<string>(spine, studRadius), place[2]],
        surface: { type: "point" },
        matter: "steel",
      },
      ...body.sites,
    },
    rig: {
      // 0 while the lock holds; the knife shows nothing of it.
      channels: [{ id: "lockRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [
        {
          type: "sum",
          id: "bladeLock",
          terms: [{ coordinate: { of: "blade" }, factor: 1 }],
          range: { least: OPEN, most: OPEN },
          while: [
            { coordinate: { of: "blade" }, range: { least: OPEN, most: OPEN } },
            { coordinate: { of: "lockRelease" }, range: { least: 0, most: 0 } },
          ],
        },
      ],
    },
  });
}

/**
 * Two scales on a spacer. Beside the stud and over the pivot they stand lower than the shut
 * spine by a stud's thickness, so the stud meets nothing on its way round.
 */
function handleOf(
  size: Sizes,
  { bladeWidth, slot, spacerHeight }: Detail,
  pivot: Measure,
): Parameters<typeof fitHandle>[2] {
  const { handle, width, thickness, stud, studRadius } = size;
  const foot: Measure = scaled<string>(-0.5, width);
  const scale: Measure = scaled<string>(0.5, difference<string>(thickness, slot));
  const clear: Measure = scaled<string>(2, studRadius);
  const notch: Measure = difference<string>(pivot, sum<string>(stud, clear));
  const low: Measure = difference<string>(
    difference<string>(scaled<string>(0.5, bladeWidth), clear),
    foot,
  );
  const front: Measure = difference<string>(handle, notch);
  const pieces: Record<string, IObjectPart.IPiece> = {
    spacer: boxPiece([slot, spacerHeight, handle], {
      matter: "steel",
      at: [0, sum<string>(foot, scaled<string>(0.5, spacerHeight)), scaled<string>(0.5, handle)],
    }),
  };
  const matter = {
    matter: "plastic",
    kgPerM3: MATERIAL_DENSITIES.epoxyGlassFibre,
  } as const;
  for (const [name, sign] of [["scaleLeft", 1], ["scaleRight", -1]] as const) {
    const x: Measure = scaled<string>(scaled<string>(0.5, sign), sum<string>(slot, scale));
    pieces[name] = boxPiece([scale, width, notch], {
      ...matter,
      at: [x, 0, scaled<string>(0.5, notch)],
    });
    pieces[`${name}Front`] = boxPiece([scale, low, front], {
      ...matter,
      at: [
        x,
        sum<string>(foot, scaled<string>(0.5, low)),
        sum<string>(notch, scaled<string>(0.5, front)),
      ],
    });
  }
  return {
    pieces,
    sites: {
      grip: {
        at: [0, foot, scaled<string>(0.5, handle)],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "rectangle", width: handle, depth: thickness },
        matter: "plastic",
      },
    },
  };
}

/** The blade from its whole ricasso over the ground edge to its point. */
function bladeOf(
  { blade, bladeThickness }: Sizes,
  { bladeWidth, edgeThickness, ricasso, pointLength }: Detail,
  shape: AutoMovieArchetypeFoldingKnife.IShape,
): IObjectPart.IPiece["drawing"] {
  const half: Measure = scaled<string>(0.5, bladeWidth);
  const point = (share: number): Measure =>
    difference<string>(blade, scaled<string>(difference<string>(1, share), pointLength));
  const section = (
    along: Measure,
    spine: Measure,
    edge: Measure,
    front: Measure,
  ): AutoMovieArchetypeSketch.ISection => {
    const knot = (
      side: 1 | -1,
      thick: Measure,
      z: Measure,
    ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
      point: [scaled<string>(scaled<string>(0.5, side), thick), scaled<string>(z, half)],
      corner: true,
    });
    return AutoMovieArchetypeSketch.section<string>(difference<string>(along, scaled<string>(0.5, blade)), [
      knot(1, front, edge),
      knot(1, bladeThickness, spine),
      knot(-1, bladeThickness, spine),
      knot(-1, front, edge),
    ]);
  };
  return AutoMovieArchetypeSketch.loft<string>([
    section(0, 1, -1, bladeThickness),
    section(ricasso, 1, -1, bladeThickness),
    section(scaled<string>(sum<string>(1, shape.grind), ricasso), 1, -1, edgeThickness),
    section(point(0), 1, -1, edgeThickness),
    section(point(shape.shoulder), shape.spine, scaled<string>(-1, shape.edge), edgeThickness),
    section(
      blade, sum<string>(shape.tip, shape.blunt), difference<string>(shape.tip, shape.blunt),
      edgeThickness,
    ),
  ]);
}
