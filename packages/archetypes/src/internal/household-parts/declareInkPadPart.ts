import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DESK_TOOLS_COLORS } from "../desk-tools/DESK_TOOLS_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** A shut ink pad: a felt block that stands proud of its tray under a hollow lid. */
export function declareInkPadPart(
  params: AutoMovieArchetypeDeskTools.IInkPadPartParams,
  reference: (typeof AutoMovieArchetypeDeskTools.REFERENCE)["inkPad"],
  stock: AutoMovieArchetypeDeskTools.IInkPadBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...DESK_TOOLS_COLORS.inkPad, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { width, depth, trayHeight: tray, lidHeight: lid, inset } = size;
  const floor: Measure = scaled<string>(build.floor, tray);
  const lip: Measure = scaled<string>(build.lip, lid);
  const roof: Measure = difference<string>(lid, lip);
  const wall: Measure = scaled<string>(build.wall, inset);
  const face: Measure = sum<string>(tray, size.padThickness);
  const [inner, reach]: readonly [Measure, Measure] = [
    difference<string>(width, scaled<string>(2, inset)),
    difference<string>(depth, scaled<string>(2, inset)),
  ];
  const plastic = { matter: "plastic", color: colors.case } as const;
  const within = (whole: Measure): Measure => difference<string>(whole, scaled<string>(2, wall));
  const rectangle = (across: Measure, along: Measure) =>
    ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([x, y]) => ({
      x: scaled<string>(x, across),
      y: scaled<string>(y, along),
    }));
  /** The wall round the case, from one height up. */
  const rim = (low: Measure, height: Measure, on?: string): IObjectPart.IPiece => ({
    ...plastic,
    ...(on !== undefined ? { on } : {}),
    at: [0, sum<string>(low, scaled<string>(0.5, height)), 0],
    turn: OBJECT_TURNS.Y_TO_NEG_Z,
    shape: {
      type: "extrusion",
      outer: rectangle(width, depth),
      holes: [rectangle(within(width), within(depth))],
      depth: height,
    },
    volume: product<string>(
      height,
      difference<string>(
        product<string>(width, depth),
        product<string>(within(width), within(depth)),
      ),
    ),
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        trayFloor: boxPiece([width, floor, depth], {
          ...plastic,
          at: [0, scaled<string>(0.5, floor), 0],
        }),
        trayRim: rim(floor, difference<string>(tray, floor)),
        pad: boxPiece([inner, difference<string>(face, floor), reach], {
          matter: "fabric",
          color: colors.pad,
          at: [0, scaled<string>(0.5, sum<string>(face, floor)), 0],
        }),
        lidRim: rim(tray, lip, "lid"),
        lidTop: boxPiece([width, roof, depth], {
          ...plastic,
          on: "lid",
          at: [0, sum<string>(sum<string>(tray, lip), scaled<string>(0.5, roof)), 0],
        }),
      },
      [
        [/^(?:trayFloor|lidTop)$/, FIXTURE_DRESSES.housing],
        [/^pad$/, APPARATUS_DRESSES.cushionY],
      ],
    ),
    moves: {
      lid: {
        type: "hinge",
        range: [0, build.opening],
        at: [0, tray, scaled<string>(-0.5, depth)],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      padFace: {
        at: [0, face, 0],
        surface: { type: "rectangle", width: inner, depth: reach },
        matter: "fabric",
      },
      lidEdge: bodyGrip(
        [0, sum<string>(tray, scaled<string>(0.5, lid)), scaled<string>(0.5, depth)],
        "x+z",
        width,
        scaled<string>(0.5, lid),
        { matter: "plastic", on: "lid" },
      ),
    },
  });
}
