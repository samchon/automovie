import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { joinObjects } from "../object-parts/joinObjects";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { rodPiece } from "../object-parts/rodPiece";
import { roundVessel } from "../object-parts/roundVessel";
import { wallBar } from "../object-parts/wallBar";
import { weighedPieces } from "../object-parts/weighedPieces";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { POT_WALL } from "./POT_WALL";
import { declarePotLidPart } from "./declarePotLidPart";

type Measure = IObjectPart.Measure;

/** Outer diameter of the saucepan's long tube and of a stockpot's bent rods, metres, both estimates. */
const HANDLES = { saucepan: 0.025, stockpot: 0.012 } as const;

/** A steel saucepan or stockpot with its handles and, where asked for, a lid that lifts off. */
export function declareCookingPotPart(
  params: AutoMovieArchetypeCookingPot.IPartParams,
  sizes: Readonly<Record<AutoMovieArchetypeCookingPot.Kind, Readonly<Record<"diameter" | "height" | "mass", number>>>>,
  builds: typeof AutoMovieArchetypeCookingPot.BUILDS,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeCookingPot.Kind = params.kind ?? "saucepan";
  const build = builds[kind];
  const matter: IObjectPart.Matter = params.matter ?? "steel";
  const { size, kg } = ownSizes(sizes[kind], params, [
    params.wall,
    params.matter,
    params.handleDiameter,
    params.handleLength,
  ]);
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const wall: Measure = params.wall ?? POT_WALL.wall;
  const thick: Measure = params.handleDiameter ?? HANDLES[kind];
  const handleRadius: Measure = scaled<string>(0.5, thick);
  const level: Measure = difference<string>(size.height, build.grip);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius },
      { y: size.height, radius },
    ],
    wall,
    floor: POT_WALL.floor,
    matter,
  });
  const body = {
    pieces: painted(
      {
        body: {
          ...vessel.pieces.body,
          drawing: turnedWall<string>({
            foot: radius,
            rim: radius,
            wall,
            height: size.height,
          }),
        },
      },
      params.colors?.body,
    ),
    sites: {
      rest: vessel.sites.rest,
      inside: vessel.sites.inside,
      mouth: vessel.sites.mouth,
      edge: vessel.sites.edge,
    },
  };
  const bar = (side: "left" | "right") => {
    const { pieces, site } = wallBar(`${side}Handle`, {
      side,
      height: level,
      wallRadius: radius,
      wall,
      length: params.handleLength ?? SIDE.length,
      radius: handleRadius,
      stand: SIDE.stand,
      matter,
    });
    return { pieces, sites: { [`${side}Grip`]: site } };
  };
  const held =
    kind === "stockpot"
      ? joinObjects(bar("left"), bar("right"))
      : longHandle(params.handleLength ?? LONG, radius, level, handleRadius, wall, matter);
  const pot = joinObjects(body, {
    ...held,
    pieces: dressPieces(painted(held.pieces, params.colors?.handle), [
      [/^(?:handle|.*Bar)$/, ROUND_DRESSES.contouredGrip],
      [/Post[AB]$/, ROUND_DRESSES.bar],
    ]),
  });
  if (params.lid === undefined || params.lid === false)
    return declareObjectPart({ kg, pieces: pot.pieces, sites: pot.sites });
  const lip: Measure = build.lid.lip;
  const open = weighedPieces("pot", params.kg === undefined ? kg : undefined, pot.pieces);
  // The recorded mass is that of the open pot, so its lid comes on top of it.
  return declareObjectPart({
    kg: params.kg,
    pieces: open.pieces,
    rig: { loose: [{ type: "joints", id: "looseLid", joints: ["lid"] }] },
    moves: {
      lid: {
        type: "slide",
        range: [0, params.lift ?? build.lid.lift],
        at: [0, size.height, 0],
        drive: "independent",
      },
    },
    components: {
      ...open.components,
      cover: {
        part:
          params.lid === true
            ? declarePotLidPart(
                {
                  diameter: size.diameter,
                  wall,
                  matter,
                  ...(params.colors !== undefined ? { colors: params.colors } : {}),
                },
                build.lid,
              )
            : params.lid,
        on: "lid",
        at: [0, difference<string>(size.height, lip), 0],
        sites: { lidGrip: "lidGrip" },
      },
    },
    sites: pot.sites,
  });
}

/** Length of a saucepan's handle beyond its wall, metres, an estimate. */
const LONG: number = 0.18;

/** Length of a stockpot's bar and its way from the wall, metres, both estimates. */
const SIDE = { length: 0.1, stand: 0.03 } as const;

/** One level tube whose root lies in the wall. */
function longHandle(
  length: Measure,
  wallRadius: Measure,
  level: Measure,
  radius: Measure,
  wall: Measure,
  matter: IObjectPart.Matter,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  return {
    pieces: {
      handle: rodPiece(radius, sum<string>(length, wall), {
        matter,
        bore: difference<string>(radius, POT_WALL.tube),
        at: [
          sum<string>(wallRadius, scaled<string>(0.5, difference<string>(length, wall))),
          level,
          0,
        ],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    },
    sites: {
      grip: bodyGrip(
        [sum<string>(wallRadius, scaled<string>(0.5, length)), level, 0],
        "x+y",
        length,
        radius,
        { matter },
      ),
    },
  };
}
