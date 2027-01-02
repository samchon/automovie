import { SCENIC_BASKET_PART_REFERENCE } from "./SCENIC_BASKET_PART_REFERENCE";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeScenicBasket } from "../../../../templates/props/AutoMovieArchetypeScenicBasket";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SCENIC_BASKET_BUILDS } from "../container-geometry/SCENIC_BASKET_BUILDS";
import { SCENIC_BASKET_COLORS } from "../container-geometry/SCENIC_BASKET_COLORS";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { grooves } from "../detail-forms/grooves";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { capPiece } from "../object-parts/capPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";
import { vesselPiece } from "../object-parts/vesselPiece";

type Measure = IObjectPart.Measure;
type TubeStation = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube.IStation, string>;

const isValidCount = (value: number, least: number): boolean =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= least;

const ELLIPSE_SEGMENTS = 24;

function ellipseRing(rx: Measure, rz: Measure, y: Measure) {
  return Array.from({ length: ELLIPSE_SEGMENTS }, (_, index) => {
    const deg = (index * 360) / ELLIPSE_SEGMENTS;
    return {
      x: AutoMovieArchetypeMeasure.product([rx, AutoMovieArchetypeMeasure.cos(deg)]),
      y,
      z: AutoMovieArchetypeMeasure.product([rz, AutoMovieArchetypeMeasure.sin(deg)]),
    };
  });
}

/** A round or elliptical coil basket with a lid that lifts off, or a flared fish basket of flat panels. */
export function declareScenicBasketPart(
  params: AutoMovieArchetypeScenicBasket.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScenicBasket.PART_REFERENCE = SCENIC_BASKET_PART_REFERENCE;
  const hasOval = params.width !== undefined || params.depth !== undefined;
  if (params.kind === "woodenFishBasket") {
    const { size, kg } = ownSizes(reference, params, [params.kind, params.build, params.width, params.depth]);
    const radius: Measure = scaled<string>(0.5, size.diameter);
    const rx: Measure = hasOval ? scaled<string>(0.5, params.width ?? size.diameter) : radius;
    const rz: Measure = hasOval ? scaled<string>(0.5, params.depth ?? size.diameter) : radius;
    const elliptical = params.width !== undefined && params.depth !== undefined && params.width !== params.depth;
    return declareFishBasket(params, radius, rx, rz, elliptical || hasOval, size.height, kg);
  }
  const piece: AutoMovieArchetypeScenicBasket.Piece = params.piece ?? "whole";
  const effectiveBuild: Partial<AutoMovieArchetypeScenicBasket.ICoilBuild> | undefined =
    piece === "lid" && params.build !== undefined
      ? (({ coils: _coils, groove: _groove, ...rest }) => rest)(params.build)
      : params.build;
  const { size, kg } = ownSizes(reference, params, [params.kind, params.piece, effectiveBuild, params.width, params.depth]);
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const rx: Measure = hasOval ? scaled<string>(0.5, params.width ?? size.diameter) : radius;
  const rz: Measure = hasOval ? scaled<string>(0.5, params.depth ?? size.diameter) : radius;
  const elliptical = params.width !== undefined && params.depth !== undefined && params.width !== params.depth;
  return declareCoilBasket(piece, effectiveBuild, params.colors, radius, rx, rz, elliptical, size.height, kg);
}

function declareFishBasket(
  params: AutoMovieArchetypeScenicBasket.IFishPartParams,
  radius: Measure,
  rx: Measure,
  rz: Measure,
  oval: boolean,
  height: Measure,
  kg: number | undefined,
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeScenicBasket.IFishBuild = {
    ...SCENIC_BASKET_BUILDS.woodenFishBasket,
    ...params.build,
  };
  const colors = {
    ...SCENIC_BASKET_COLORS.woodenFishBasket,
    ...params.colors,
  };
  const floorRadius: Measure = scaled<string>(build.floorWidth, radius);
  const floorRx: Measure = scaled<string>(build.floorWidth, rx);
  const floorRz: Measure = scaled<string>(build.floorWidth, rz);
  const floorHeight: Measure = scaled<string>(build.floor, height);
  const wall: Measure = scaled<string>(build.wall, radius);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: floorRadius },
      { y: height, radius },
    ],
    wall,
    floor: floorHeight,
    matter: "wood",
  });

  const pieces: Record<string, IObjectPart.IPiece> = {
    floor: {
      matter: "wood",
      kgPerM3: WOVEN,
      color: colors.floor,
      shape: oval
        ? {
            type: "loft",
            outer: [ellipseRing(floorRx, floorRz, 0), ellipseRing(floorRx, floorRz, floorHeight)],
          }
        : {
            type: "tube",
            stations: [
              { y: 0, outer: floorRadius },
              { y: floorHeight, outer: floorRadius },
            ],
          },
    },
  };

  if (isValidCount(build.panels, 3)) {
    const wallBlend: Measure = difference<never>(1, build.floor);
    const rFloorOutX: Measure = sum<string>(scaled<string>(wallBlend, floorRx), scaled<string>(build.floor, rx));
    const rFloorOutZ: Measure = sum<string>(scaled<string>(wallBlend, floorRz), scaled<string>(build.floor, rz));
    const rFloorInX: Measure = difference<string>(rFloorOutX, wall);
    const rFloorInZ: Measure = difference<string>(rFloorOutZ, wall);
    const rRimInX: Measure = difference<string>(rx, wall);
    const rRimInZ: Measure = difference<string>(rz, wall);
    const step: Measure = AutoMovieArchetypeMeasure.ratio(360, build.panels);
    for (let index = 0; index < build.panels; ++index) {
      const arc = {
        from: AutoMovieArchetypeMeasure.product([index, step]),
        to: AutoMovieArchetypeMeasure.product([index + 1, step]),
      };
      pieces[`willow-panel-${index}`] = {
        matter: "wood",
        kgPerM3: WOVEN,
        color: colors.panels[index % colors.panels.length]!,
        shape: {
          type: "loft",
          outer: [
            { y: floorHeight, radius: { x: rFloorOutX, z: rFloorOutZ }, segments: 1, arc },
            { y: height, radius: { x: rx, z: rz }, segments: 1, arc },
          ],
          inner: [
            { y: floorHeight, radius: { x: rFloorInX, z: rFloorInZ }, segments: 1, arc },
            { y: height, radius: { x: rRimInX, z: rRimInZ }, segments: 1, arc },
          ],
        },
        drawing: WILLOW_PANEL_DRESS,
      };
    }
  }

  return declareObjectPart({
    kg,
    pieces,
    sites: vessel.sites,
    counts: {
      panels: {
        count: build.panels,
        least: 3,
        reason: "A fish basket needs at least three panels.",
      },
    },
  });
}

function declareCoilBasket(
  piece: AutoMovieArchetypeScenicBasket.Piece,
  buildOverrides: Partial<AutoMovieArchetypeScenicBasket.ICoilBuild> | undefined,
  colorOverrides: Readonly<Partial<AutoMovieArchetypeScenicBasket.IColors["coilBasket"]>> | undefined,
  radius: Measure,
  rx: Measure,
  rz: Measure,
  elliptical: boolean,
  height: Measure,
  kg: number | undefined,
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeScenicBasket.ICoilBuild = {
    ...SCENIC_BASKET_BUILDS.coilBasket,
    ...buildOverrides,
  };
  const colors = {
    ...SCENIC_BASKET_COLORS.coilBasket,
    ...colorOverrides,
  };
  const wall: Measure = scaled<string>(build.wall, radius);
  const cover: Measure = scaled<string>(build.lid, height);
  const rim: Measure = difference<string>(height, cover);
  const crown: Measure = scaled<string>(build.lidWidth, radius);
  const crownX: Measure = scaled<string>(build.lidWidth, rx);
  const crownZ: Measure = scaled<string>(build.lidWidth, rz);
  const lipHeight: Measure = scaled<string>(build.lip, height);
  const lipOuter: Measure = difference<string>(difference<string>(radius, wall), scaled<string>(build.slack, wall));
  const lipInner: Measure = difference<string>(lipOuter, wall);
  const lidOf = (
    y: Measure,
    topY: Measure,
    on: Pick<IObjectPart.IPlaced, "on">,
  ): Required<Pick<IObjectPart, "pieces" | "sites">> => ({
    pieces: {
      cover: elliptical
        ? {
            ...on,
            matter: "wood",
            kgPerM3: WOVEN,
            color: colors.lid,
            at: [0, y, 0],
            shape: {
              type: "loft",
              closed: true,
              outer: [ellipseRing(rx, rz, 0), ellipseRing(crownX, crownZ, cover)],
            },
          }
        : capPiece(
            {
              radius,
              top: crown,
              height: cover,
              wall,
              roof: scaled<string>(build.roof, cover),
            },
            {
              ...on,
              matter: "wood",
              kgPerM3: WOVEN,
              color: colors.lid,
              at: [0, y, 0],
              drawing: COIL_DRESS,
            },
          ),
      lidLip: {
        ...on,
        matter: "wood",
        drawn: true,
        color: colors.lid,
        at: [0, y, 0],
        shape: {
          type: "tube",
          stations: [
            { y: scaled<string>(-1, lipHeight), outer: lipOuter, inner: lipInner },
            { y: 0, outer: lipOuter, inner: lipInner },
          ],
        },
      },
    },
    sites: {
      top: {
        ...on,
        at: [0, topY, 0],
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

  const footTop: Measure = scaled<string>(build.foot, height);
  const footRadius: Measure = scaled<string>(build.footWidth, radius);
  const footRx: Measure = scaled<string>(build.footWidth, rx);
  const footRz: Measure = scaled<string>(build.footWidth, rz);
  const floorHeight: Measure = scaled<string>(scaled<never>(build.floor, build.foot), height);
  const innerRadius: Measure = difference<string>(radius, wall);
  const innerRx: Measure = difference<string>(rx, wall);
  const innerRz: Measure = difference<string>(rz, wall);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: footRadius },
      { y: footTop, radius },
      { y: rim, radius },
    ],
    held: 1,
    wall,
    floor: floorHeight,
    matter: "wood",
  });

  const pieces: Record<string, IObjectPart.IPiece> = {
    foot: elliptical
      ? {
          matter: "wood",
          kgPerM3: WOVEN,
          color: colors.foot,
          shape: {
            type: "loft",
            closed: true,
            outer: [ellipseRing(footRx, footRz, 0), ellipseRing(rx, rz, footTop)],
            inner: [
              ellipseRing(difference<string>(footRx, wall), difference<string>(footRz, wall), 0),
              ellipseRing(innerRx, innerRz, footTop),
            ],
            floorThickness: floorHeight,
          },
        }
      : vesselPiece(
          [
            { y: 0, radius: footRadius },
            { y: footTop, radius },
          ],
          wall,
          floorHeight,
          { matter: "wood", kgPerM3: WOVEN, color: colors.foot },
        ),
  };

  if (isValidCount(build.coils, 1)) {
    const wallHeight: Measure = difference<string>(rim, footTop);
    const grooveScale: Measure = difference<never>(1, build.groove);
    if (elliptical) {
      const outer: ReturnType<typeof ellipseRing>[] = [];
      const inner: ReturnType<typeof ellipseRing>[] = [];
      for (let index = 0; index < build.coils; ++index) {
        const y0 = sum<string>(footTop, scaled<string>(AutoMovieArchetypeMeasure.ratio(index, build.coils), wallHeight));
        const y1 = sum<string>(
          footTop,
          scaled<string>(AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.sum([index, 0.5]), build.coils), wallHeight),
        );
        outer.push(ellipseRing(scaled<string>(grooveScale, rx), scaled<string>(grooveScale, rz), y0));
        inner.push(ellipseRing(innerRx, innerRz, y0));
        outer.push(ellipseRing(rx, rz, y1));
        inner.push(ellipseRing(innerRx, innerRz, y1));
      }
      outer.push(ellipseRing(scaled<string>(grooveScale, rx), scaled<string>(grooveScale, rz), rim));
      inner.push(ellipseRing(innerRx, innerRz, rim));
      pieces.body = {
        matter: "wood",
        kgPerM3: WOVEN,
        color: colors.body,
        shape: { type: "loft", closed: true, outer, inner },
        drawing: coilDress(build.coils, build.groove),
      };
    } else {
      const grooveRadius: Measure = scaled<string>(grooveScale, radius);
      const stations: TubeStation[] = [];
      for (let index = 0; index < build.coils; ++index) {
        stations.push({
          y: sum<string>(footTop, scaled<string>(AutoMovieArchetypeMeasure.ratio(index, build.coils), wallHeight)),
          outer: grooveRadius,
          inner: innerRadius,
        });
        stations.push({
          y: sum<string>(
            footTop,
            scaled<string>(AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.sum([index, 0.5]), build.coils), wallHeight),
          ),
          outer: radius,
          inner: innerRadius,
        });
      }
      stations.push({ y: rim, outer: grooveRadius, inner: innerRadius });
      pieces.body = {
        matter: "wood",
        kgPerM3: WOVEN,
        color: colors.body,
        shape: { type: "tube", stations },
        drawing: coilDress(build.coils, build.groove),
      };
    }
  }

  const lid = piece === "whole" ? lidOf(rim, height, { on: "lid" }) : undefined;
  return declareObjectPart({
    kg,
    pieces: { ...pieces, ...lid?.pieces },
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
    ...(lid === undefined
      ? {}
      : { rig: { loose: [{ type: "joints", id: "looseLid", joints: ["lid"] }] } }),
    sites: { ...vessel.sites, ...lid?.sites },
    counts: {
      coils: {
        count: build.coils,
        least: 1,
        reason: "A coil basket needs at least one coil.",
      },
    },
  });
}

/** Kilograms per cubic metre of woven straw or slats over the whole wall, an estimate. */
const WOVEN = 150;

/** Horizontal woven coils along a round basket wall matching the authored coil count and groove. */
function coilDress(coils: number, groove: number) {
  const floor = 1 - groove;
  const meridian: [number, number][] = [];
  for (let index = 0; index < coils; ++index) {
    meridian.push([floor, index / coils]);
    meridian.push([1, (index + 0.5) / coils]);
  }
  meridian.push([floor, 1]);
  return turnedForm(meridian);
}

/** Horizontal woven coils along a domed cover. */
const COIL_DRESS = turnedForm([
  [0.72, 0],
  [0.95, 0.04],
  ...grooves(0.06, 0.92, 12, 0.9, 1),
  [0.98, 0.96],
  [0.82, 1],
]);

/** Horizontal woven willow strips across the wall of a flared fish-basket panel. */
const WILLOW_PANEL_DRESS: IDetailForm.Dress = (() => {
  const section: IDetailForm.Meridian<IDetailForm.Length<never>> = [
    [1, 0],
    ...grooves(0.04, 0.91, 12, 0.87, 1),
    [1, 0.93],
    [0.93, 0.98],
    [0.7, 1],
    [0.25, 1],
    [0, 0.97],
    [0, 0],
  ];
  const points = section.map(([share, height]) => [share, height] as const);
  return {
    type: "finish",
    unit: "wall",
    bodies: [
      {
        form: {
          type: "turned",
          wall: true,
          meridian: [...points, points[0]!],
        },
      },
    ],
  };
})();
