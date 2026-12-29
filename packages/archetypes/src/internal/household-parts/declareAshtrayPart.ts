import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeAshtray } from "../../models/props/household/AutoMovieArchetypeAshtray";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { roundVessel } from "../object-parts/roundVessel";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { vesselPiece } from "../object-parts/vesselPiece";

type Measure = IObjectPart.Measure;

/** An ashtray whose rim is cut into arcs, with a rest for a cigarette in every notch. */
export function declareAshtrayPart(
  params: AutoMovieArchetypeAshtray.IPartParams,
  models: typeof AutoMovieArchetypeAshtray.MODELS,
  build: typeof AutoMovieArchetypeAshtray.BUILD,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? "glass";
  const { count: stated, turn, depth } = { ...build.notches, ...params.notches };
  const count: number = builtCount(stated, 0);
  const { size, kg } = ownSizes(
    models[params.model ?? "nachtmann"] as Readonly<
      Record<AutoMovieArchetypeAshtray.Dimension, number>
    >,
    params,
    [params.wall, params.matter, params.notches],
  );
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const wall: Measure = params.wall ?? build.wall;
  const floor: Measure = params.wall ?? build.floor;
  const bore: Measure = difference<string>(radius, wall);
  const cut: Measure = scaled<string>(depth, difference<string>(size.height, floor));
  const bottom: Measure = count === 0 ? size.height : difference<string>(size.height, cut);
  // The arcs lie about the axes, so that the cut rim keeps its full diameter.
  const pitch: number = 360 / count;
  const half: number = (pitch - turn) / 2;
  const pieces: Record<string, IObjectPart.IPiece> = {
    body: vesselPiece(
      [
        { y: 0, radius },
        { y: bottom, radius },
      ],
      wall,
      floor,
      { matter },
    ),
  };
  const rests: Record<string, IObjectPart.ISite> = {};
  const middle: Measure = difference<string>(radius, scaled<string>(0.5, wall));
  for (let index: number = 0; index < count; ++index) {
    const arc = { from: index * pitch - half, to: index * pitch + half };
    pieces[`rim${index}`] = turnedPiece(
      [
        { y: 0, radius, bore },
        { y: cut, radius, bore },
      ],
      {
        matter,
        at: [0, bottom, 0],
        arc,
        drawing: turnedWall<string>({
          foot: radius,
          rim: radius,
          wall,
          height: cut,
          arc,
        }),
      },
    );
    const bearing: number = (index + 0.5) * pitch;
    rests[`rest-${index}`] = {
      at: [
        MEASURE.times(MEASURE.cosine(bearing), middle),
        bottom,
        MEASURE.times(MEASURE.sine(bearing), middle),
      ],
      turn: tilted("y", -bearing),
      surface: {
        type: "rectangle",
        width: wall,
        // The chord across the notch.
        depth: MEASURE.times(2, MEASURE.times(MEASURE.sine(0.5 * turn), radius)),
      },
      matter,
    };
  }
  const vessel = roundVessel({
    outline: [
      { y: 0, radius },
      { y: size.height, radius },
    ],
    wall,
    floor,
    matter,
  });
  return declareObjectPart({
    counts: {
      notches: { count: stated, least: 0, reason: "The rim can be unbroken." },
    },
    kg,
    pieces: painted(pieces, params.color),
    sites: {
      ...vessel.sites,
      ...rests,
      body: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius },
        matter,
      },
    },
  });
}
