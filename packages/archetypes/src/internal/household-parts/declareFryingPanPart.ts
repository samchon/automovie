import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { joinObjects } from "../object-parts/joinObjects";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { roundVessel } from "../object-parts/roundVessel";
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
} {
  const { handleLength, handleRise: rise, handleWidth, handleThickness } = size;
  const root: Measure = scaled<string>(build.root, size.depth);
  // The reach counts from the rim's inner edge.
  const reach: Measure = difference<string>(
    sum<string>(
      difference<string>(scaled<string>(0.5, size.diameter), size.wallThickness),
      handleLength,
    ),
    from,
  );
  const length: Measure = { dimension: "length" };
  const width: Measure = { dimension: "width" };
  const thickness: Measure = { dimension: "thickness" };
  const { tang, tangWidth, tangThickness } = build;
  const held = difference<never>(1, tang);
  const lay = (center: IAutoMovieModelDeclaration.IExpression<never>): Pick<IObjectPart.IPiece, "at" | "facing" | "mount" | "sizing"> => ({
    at: [0, root, from],
    facing: { out: [0, rise, reach], along: [1, 0, 0] },
    mount: [0, scaled<string>(scaled<never>(-1, center), length), 0],
    sizing: {
      draw: {
        family: "panHandle",
        units: { length: "m", rise: "m", reach: "m", width: "m", thickness: "m" },
        laws: { length: { type: "distance", offsets: ["rise", "reach"] } },
      },
      bindings: { rise, reach, width: handleWidth, thickness: handleThickness },
    },
  });
  return {
    pieces: {
      tang: boxPiece(
        [
          scaled<string>(tangWidth, width),
          scaled<string>(tang, length),
          scaled<string>(tangThickness, thickness),
        ],
        { matter: "steel", ...lay(scaled<never>(0.5, tang)) },
      ),
      handle: boxPiece([width, scaled<string>(held, length), thickness], {
        matter: "wood",
        ...lay(sum<never>(tang, scaled<never>(0.5, held))),
        slab: {
          along: "z",
          corner: scaled<string>(0.4, width),
          round: scaled<string>(0.4, thickness),
        },
        sites: {
          grip: {
            facing: { out: [0, 0, -1], along: [0, 1, 0] },
            surface: {
              type: "span",
              length: scaled<string>(held, length),
              radius: scaled<string>(0.5, thickness),
            },
            matter: "wood",
          },
        },
      }),
    },
  };
}
