import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { joinObjects } from "../object-parts/joinObjects";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { product } from "../object-parts/product";
import { roundVessel } from "../object-parts/roundVessel";
import { tilted } from "../object-parts/tilted";
import { wallBar } from "../object-parts/wallBar";

type Measure = IObjectPart.Measure;

/** A skillet on its base, its long handle rising toward `+Z`. */
export function declareFryingPanPart(
  params: AutoMovieArchetypeFryingPan.IPartParams,
  reference: typeof AutoMovieArchetypeFryingPan.REFERENCE,
  build: typeof AutoMovieArchetypeFryingPan.BUILD,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? "aluminium";
  const { size, kg } = ownSizes(reference, params, [params.matter, params.helperHandle]);
  const { diameter, depth, floorDiameter, wallThickness: wall } = size;
  const rim: Measure = scaled<string>(0.5, diameter);
  const foot: Measure = sum<string>(scaled<string>(0.5, floorDiameter), wall);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: foot },
      { y: depth, radius: rim },
    ],
    wall,
    floor: wall,
    matter,
  });
  // The outside of the leaning wall at a share of the depth.
  const wallAt = (share: number): Measure =>
    sum<string>(foot, scaled<string>(share, difference<string>(rim, foot)));
  const helper = params.helperHandle;
  const loop =
    helper === undefined
      ? undefined
      : wallBar("helper", {
          side: "back",
          height: scaled<string>(build.helper, depth),
          wallRadius: wallAt(build.helper),
          wall,
          length: sum<string>(helper.width, scaled<string>(2, helper.thickness)),
          radius: scaled<string>(0.5, helper.thickness),
          stand: difference<string>(helper.length, scaled<string>(0.5, helper.thickness)),
          matter: "steel",
        });
  const { colors = {} } = params;
  const handle = longHandle(
    size,
    build,
    difference<string>(wallAt(build.root), scaled<string>(0.5, wall)),
  );
  return declareObjectPart({
    kg,
    ...joinObjects(
      {
        pieces: painted(vessel.pieces, colors.pan),
        sites: {
          rest: vessel.sites.rest,
          inside: vessel.sites.inside,
          mouth: vessel.sites.mouth,
          edge: vessel.sites.edge,
        },
      },
      {
        ...handle,
        pieces: {
          ...painted({ tang: handle.pieces.tang }, colors.fitting),
          ...painted({ handle: handle.pieces.handle }, colors.handle),
        },
      },
      loop === undefined
        ? {}
        : { pieces: painted(loop.pieces, colors.fitting), sites: { helperGrip: loop.site } },
    ),
  });
}

/** A steel tang out of the wall and the wooden handle on it, both along one rising line. */
function longHandle(
  size: Readonly<
    Record<
      "diameter" | "depth" | "wallThickness" | "handleLength" | "handleRise" | "handleWidth" | "handleThickness",
      Measure
    >
  >,
  build: typeof AutoMovieArchetypeFryingPan.BUILD,
  from: Measure,
): {
  readonly pieces: Record<"tang" | "handle", IObjectPart.IPiece>;
  readonly sites: Record<"grip", IObjectPart.ISite>;
} {
  const { handleLength, handleRise: rise, handleWidth: width, handleThickness: thickness } = size;
  const root: Measure = scaled<string>(build.root, size.depth);
  // The reach counts from the rim's inner edge.
  const reach: Measure = difference<string>(
    sum<string>(
      difference<string>(scaled<string>(0.5, size.diameter), size.wallThickness),
      handleLength,
    ),
    from,
  );
  const length: Measure = {
    function: "sqrt",
    of: sum<string>(product<string>(reach, reach), product<string>(rise, rise)),
  };
  const slope: Measure = { function: "atan", of: quotient<string>(rise, reach) };
  const along = (share: number): IObjectPart.Point => [
    0,
    sum<string>(root, scaled<string>(share, rise)),
    sum<string>(from, scaled<string>(share, reach)),
  ];
  const { tang, tangWidth, tangThickness } = build;
  const turn: IObjectPart.Turn = tilted("x", difference<string>(90, slope));
  const held: number = 1 - tang;
  return {
    pieces: {
      tang: boxPiece(
        [
          scaled<string>(tangWidth, width),
          scaled<string>(tang, length),
          scaled<string>(tangThickness, thickness),
        ],
        { matter: "steel", at: along(0.5 * tang), turn },
      ),
      handle: boxPiece([width, scaled<string>(held, length), thickness], {
        matter: "wood",
        at: along(tang + 0.5 * held),
        turn,
        slab: {
          along: "z",
          corner: scaled<string>(0.4, width),
          round: scaled<string>(0.4, thickness),
        },
      }),
    },
    sites: {
      grip: {
        at: along(tang + 0.5 * held),
        turn: composedTurn(tilted("x", scaled<string>(-1, slope)), OBJECT_TURNS.X_TO_POS_Z),
        surface: {
          type: "span",
          length: scaled<string>(held, length),
          radius: scaled<string>(0.5, thickness),
        },
        matter: "wood",
      },
    },
  };
}
