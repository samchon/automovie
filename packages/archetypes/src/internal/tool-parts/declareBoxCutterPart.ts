import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

/** Room of the blade, of its thickness, and width of the slit, of the slider's; estimates. */
const CHANNEL = { height: 3, slit: 0.4 } as const;

/**
 * A box cutter along `+Z` with its slider on top. The blade lies in a channel through the
 * body, and a stem through the slit above it joins it to the slider.
 */
export function declareBoxCutterPart(
  params: AutoMovieArchetypePackingTools.IBoxCutterPartParams,
  reference: (typeof AutoMovieArchetypePackingTools.REFERENCE)["boxCutter"],
  build: AutoMovieArchetypePackingTools.IBoxCutterBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.channelHeight, params.slitWidth]);
  const { bodyLength, bodyWidth, bodyThickness, bladeLength, bladeWidth, bladeThickness } = size;
  const { sliderTravel, sliderLength, sliderWidth, sliderRise } = size;
  const channel: Measure =
    params.channelHeight ?? scaled<string>(CHANNEL.height, bladeThickness);
  const slit: Measure = params.slitWidth ?? scaled<string>(CHANNEL.slit, sliderWidth);
  // Half of the plastic beside the blade is room for it.
  const inside: Measure = scaled<string>(0.5, sum<string>(bodyWidth, bladeWidth));
  const middle: Measure = scaled<string>(0.5, bodyThickness);
  const plate: Measure = scaled<string>(0.5, difference<string>(bodyThickness, channel));
  const half: Measure = scaled<string>(0.5, bodyLength);
  const free: Measure = difference<string>(difference<string>(bodyLength, sliderTravel), sliderLength);
  const slider: Measure = sum<string>(free, scaled<string>(0.5, sliderLength));
  const bladeTop: Measure = sum<string>(middle, scaled<string>(0.5, bladeThickness));
  const stem: Measure = difference<string>(bodyThickness, bladeTop);
  const pieces: Record<string, IObjectPart.IPiece> = {
    bottom: boxPiece([bodyWidth, plate, bodyLength], {
      matter: "plastic",
      at: [0, scaled<string>(0.5, plate), half],
    }),
    blade: {
      // The box stands for the blade before its end is ground off aslant.
      ...boxPiece([bladeWidth, bladeThickness, bladeLength], {
        matter: "steel",
        on: "bladeSlider",
        at: [0, middle, difference<string>(bodyLength, scaled<string>(0.5, bladeLength))],
      }),
      drawing: bladeOf(bladeLength, bladeWidth, bladeThickness, build.slant),
    },
    stem: boxPiece(
      [scaled<string>(build.stemWide, slit), stem, scaled<string>(build.stemLong, sliderLength)],
      {
        matter: "plastic",
        on: "bladeSlider",
        at: [0, sum<string>(bladeTop, scaled<string>(0.5, stem)), slider],
      },
    ),
    slider: {
      ...boxPiece([sliderRise, sliderWidth, sliderLength], {
        matter: "plastic",
        on: "bladeSlider",
        at: [0, sum<string>(bodyThickness, scaled<string>(0.5, sliderRise)), slider],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      drawing: sliderOf(sliderLength, sliderWidth, sliderRise, build),
    },
  };
  for (const [name, sign] of [["Left", 1], ["Right", -1]] as const) {
    const wall: Measure = scaled<string>(0.5, difference<string>(bodyWidth, inside));
    const lip: Measure = scaled<string>(0.5, difference<string>(bodyWidth, slit));
    pieces[`side${name}`] = boxPiece([wall, channel, bodyLength], {
      matter: "plastic",
      at: [scaled<string>(scaled<string>(0.5, sign), difference<string>(bodyWidth, wall)), middle, half],
    });
    pieces[`lip${name}`] = boxPiece([lip, plate, bodyLength], {
      matter: "plastic",
      at: [
        scaled<string>(scaled<string>(0.5, sign), difference<string>(bodyWidth, lip)),
        difference<string>(bodyThickness, scaled<string>(0.5, plate)),
        half,
      ],
    });
  }
  return declareObjectPart({
    kg,
    pieces,
    moves: {
      bladeSlider: {
        type: "slide",
        range: [0, sliderTravel],
        at: [0, middle, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      },
    },
    sites: {
      grip: {
        at: [0, 0, scaled<string>(0.5, free)],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "rectangle", width: free, depth: bodyWidth },
        matter: "plastic",
      },
      bladeSliderPush: {
        on: "bladeSlider",
        at: [0, sum<string>(bodyThickness, sliderRise), slider],
        surface: { type: "rectangle", width: sliderWidth, depth: sliderLength },
        matter: "plastic",
      },
      tip: {
        on: "bladeSlider",
        at: [scaled<string>(0.5, bladeWidth), middle, bodyLength],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}

/** The flat blade, whose end leans back from its tip on `+X`. */
function bladeOf(
  length: Measure,
  width: Measure,
  thickness: Measure,
  slant: number,
): IObjectPart.IPiece["drawing"] {
  const end: Measure = scaled<string>(0.5, length);
  const outline = (
    [
      [0.5, scaled<string>(-1, end)],
      [0.5, end],
      [-0.5, difference<string>(end, scaled<string>(slant, width))],
      [-0.5, scaled<string>(-1, end)],
    ] as const
  ).map(([across, z]): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [scaled<string>(across, width), z],
    corner: true,
  }));
  return AutoMovieArchetypeSketch.loft<string>([
    AutoMovieArchetypeSketch.section<string>(scaled<string>(-0.5, thickness), outline),
    AutoMovieArchetypeSketch.section<string>(scaled<string>(0.5, thickness), outline),
  ]);
}

/** The slider with a hollow for the thumb between two ridges, its own `+X` down. */
function sliderOf(
  length: Measure,
  width: Measure,
  rise: Measure,
  { ridge, hollow }: AutoMovieArchetypePackingTools.IBoxCutterBuild,
): IObjectPart.IPiece["drawing"] {
  const outline = (
    [
      [0, -0.5],
      [0, 0.5],
      [1, scaled<string>(0.5, ridge)],
      [hollow.up, scaled<string>(0.5, hollow.long)],
      [hollow.up, scaled<string>(-0.5, hollow.long)],
      [1, scaled<string>(-0.5, ridge)],
    ] as const
  ).map(([up, along]): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [scaled<string>(difference<string>(0.5, up), rise), scaled<string>(along, length)],
    corner: true,
  }));
  return AutoMovieArchetypeSketch.loft<string>([
    AutoMovieArchetypeSketch.section<string>(scaled<string>(-0.5, width), outline),
    AutoMovieArchetypeSketch.section<string>(scaled<string>(0.5, width), outline),
  ]);
}
