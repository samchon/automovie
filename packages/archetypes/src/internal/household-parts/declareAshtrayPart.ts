import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeAshtray } from "../../models/props/household/AutoMovieArchetypeAshtray";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { rimSector } from "../container-geometry/rimSector";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedFrame } from "../part-templates/turnedFrame";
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
  const bottom = difference<string>(size.height, cut);
  const middle = difference<string>(radius, scaled<string>(0.5, wall));
  const { arc, bearing } = rimSector<string>({ dimension: "{notch}" }, stated, turn);
  const body = (height: Measure) => painted({
    body: vesselPiece([{ y: 0, radius }, { y: height, radius }], wall, floor, { matter }),
  }, params.color);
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
    kg,
    pieces: {},
    groups: [{
      index: "notch",
      count: { name: "notches", value: stated, least: 0, reason: "The rim can be unbroken." },
      empty: { pieces: body(size.height) },
      atFirst: { pieces: body(bottom) },
      each: {
        pieces: painted({
          "rim{notch}": turnedPiece(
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
          ),
        }, params.color),
        fixed: { "notch{notch}": turnedFrame("y", bearing) },
        sites: {
          "rest-{notch}": {
            on: "notch{notch}",
            at: [middle, bottom, 0],
            surface: {
              type: "rectangle",
              width: wall,
              // The chord across the notch.
              depth: MEASURE.times(size.diameter, MEASURE.sine(scaled<string>(0.5, turn))),
            },
            matter,
          },
        },
      },
    }],
    sites: {
      ...vessel.sites,
      body: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius },
        matter,
      },
    },
  });
}