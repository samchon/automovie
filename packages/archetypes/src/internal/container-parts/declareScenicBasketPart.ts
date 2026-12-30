import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { SCENIC_BASKET_BUILDS } from "../container-geometry/SCENIC_BASKET_BUILDS";
import { grooves } from "../detail-forms/grooves";
import { turnedForm } from "../detail-forms/turnedForm";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { capPiece } from "../object-parts/capPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";

type Measure = IObjectPart.Measure;

/** A round coil basket with a lid that lifts off, or a flared fish basket of flat panels. */
export function declareScenicBasketPart(
  params: AutoMovieArchetypeScenicBasket.IPartParams,
  reference: typeof AutoMovieArchetypeScenicBasket.PART_REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.kind, params.piece]);
  const radius: Measure = scaled<string>(0.5, size.diameter);
  return params.kind === "woodenFishBasket"
    ? declareFishBasket(radius, size.height, kg)
    : declareCoilBasket(params.piece ?? "whole", radius, size.height, kg);
}

function declareFishBasket(
  radius: Measure,
  height: Measure,
  kg: number | undefined,
): IAutoMoviePartAssembly {
  const build = SCENIC_BASKET_BUILDS.woodenFishBasket;
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: scaled<string>(build.floorWidth, radius) },
      { y: height, radius },
    ],
    wall: scaled<string>(build.wall, radius),
    floor: scaled<string>(build.floor, height),
    matter: "wood",
  });
  const { shape, ...body } = vessel.pieces.body;
  return declareObjectPart({
    kg,
    pieces: {
      body: {
        ...body,
        kgPerM3: WOVEN,
        shape: { ...shape, segments: build.panels } as IObjectPart.IPiece["shape"],
        drawing: turnedWall<string>({
          foot: scaled<string>(build.floorWidth, radius),
          rim: radius,
          wall: scaled<string>(build.wall, radius),
          height,
        }),
      },
    },
    sites: vessel.sites,
  });
}

function declareCoilBasket(
  piece: AutoMovieArchetypeScenicBasket.Piece,
  radius: Measure,
  height: Measure,
  kg: number | undefined,
): IAutoMoviePartAssembly {
  const build = SCENIC_BASKET_BUILDS.coilBasket;
  const wall: Measure = scaled<string>(build.wall, radius);
  const cover: Measure = scaled<string>(build.lid, height);
  const rim: Measure = difference<string>(height, cover);
  const crown: Measure = scaled<string>(build.lidWidth, radius);
  const lidOf = (
    y: Measure,
    height: Measure,
    on: Pick<IObjectPart.IPlaced, "on">,
  ): Required<Pick<IObjectPart, "pieces" | "sites">> => ({
    pieces: {
      cover: capPiece(
        {
          radius,
          top: crown,
          height: cover,
          wall,
          roof: scaled<string>(build.roof, cover),
        },
        { ...on, matter: "wood", kgPerM3: WOVEN, at: [0, y, 0], drawing: COIL_DRESS },
      ),
    },
    sites: {
      top: {
        ...on,
        at: [0, height, 0],
        surface: { type: "round", radius: crown },
        matter: "wood",
      },
      lidGrip: {
        ...on,
        at: [0, y, 0],
        surface: { type: "round", radius, thickness: wall },
        matter: "wood",
      },
    },
  });
  const edge: IObjectPart.ISite["surface"] = {
    type: "round",
    radius: difference<string>(radius, scaled<string>(0.5, wall)),
    thickness: wall,
  };
  if (piece === "lid") {
    const lid = lidOf(0, cover, {});
    return declareObjectPart({
      kg,
      pieces: lid.pieces,
      sites: {
        ...lid.sites,
        // It lies as the basket's `edge` does, so the lid is on when the two coincide.
        seat: { surface: edge, matter: "wood" },
        rest: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: edge, matter: "wood" },
      },
    });
  }
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: scaled<string>(build.footWidth, radius) },
      { y: scaled<string>(build.foot, height), radius },
      { y: rim, radius },
    ],
    held: 1,
    wall,
    floor: scaled<string>(scaled<never>(build.floor, build.foot), height),
    matter: "wood",
  });
  const lid = piece === "whole" ? lidOf(rim, height, { on: "lid" }) : undefined;
  return declareObjectPart({
    kg,
    pieces: {
      body: { ...vessel.pieces.body, kgPerM3: WOVEN, drawing: COIL_DRESS },
      ...lid?.pieces,
    },
    moves:
      lid === undefined
        ? {}
        : {
            lid: {
              type: "slide",
              at: [0, rim, 0],
              range: [0, scaled<string>(build.lift, height)],
            },
          },
    ...(lid === undefined ? {} : {
      rig: { loose: [{ type: "joints", id: "looseLid", joints: ["lid"] }] },
    }),
    sites: { ...vessel.sites, ...lid?.sites },
  });
}

/** Kilograms per cubic metre of woven straw or slats over the whole wall, an estimate. */
const WOVEN = 150;

/** Horizontal woven coils along a round basket wall or domed cover. */
const COIL_DRESS = turnedForm([
  [0.72, 0],
  [0.95, 0.04],
  ...grooves(0.06, 0.92, 12, 0.9, 1),
  [0.98, 0.96],
  [0.82, 1],
]);
