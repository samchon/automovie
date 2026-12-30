import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import type { IBagPartBuild } from "./IBagPartBuild";
import { sewnWalls } from "./sewnWalls";

type Measure = IObjectPart.Measure;
type Shell = Pick<IObjectPart, "pieces" | "moves" | "components" | "sites">;

/** The walls of a bag with its lid: open, with a turning top, or in two halves like a book. */
export function bagShell(
  { opening, telescope }: Pick<AutoMovieArchetypeBag.IForm, "opening" | "telescope">,
  bag: IBagPartBuild,
  lid: AutoMovieArchetypeBag.IPartParams["lid"],
): Shell {
  switch (opening) {
    case "open": {
      const box = { ...bag.size, wall: bag.build.wall };
      return {
        pieces: sewnWalls(openBoxPieces(box, { matter: bag.matter }), bag.sheet),
        sites: boxSites(box, bag.matter),
      };
    }
    case "top":
      return topShell(bag, lid);
    case "front":
      return bookShell(bag, telescope, lid);
  }
}

function topShell(
  { size, build, matter, sheet }: IBagPartBuild,
  lid: AutoMovieArchetypeBag.IPartParams["lid"],
): Shell {
  const rim: Measure = difference<string>(size.height, build.wall);
  const box = { ...size, height: rim, wall: build.wall };
  const hinge: IObjectPart.Point = [0, rim, scaled<string>(-0.5, size.depth)];
  return {
    pieces: {
      ...sewnWalls(openBoxPieces(box, { matter }), sheet),
      ...(lid === undefined
        ? {
            lidBoard: boxPiece([size.width, build.wall, size.depth], {
              matter,
              on: "lid",
              at: [0, sum<string>(rim, scaled<never>(0.5, build.wall)), 0],
            }),
          }
        : {}),
    },
    moves: {
      lid: {
        type: "hinge",
        at: hinge,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, build.opening],
      },
    },
    components:
      lid === undefined
        ? {}
        : { lidPart: { part: lid, on: "lid", at: hinge, sites: { grip: "grip" } } },
    sites: boxSites(box, matter),
  };
}

function bookShell(
  { size, build, matter, sheet }: IBagPartBuild,
  telescope: boolean,
  lid: AutoMovieArchetypeBag.IPartParams["lid"],
): Shell {
  const { width, height, depth } = size;
  const { wall, pull } = build;
  // What the bag holds lies before the posts of its pull bar.
  const room: Measure = telescope ? sum<never>(pull.inset, scaled<never>(1.5, pull.post)) : wall;
  const seam: Measure = scaled<string>(difference<never>(build.seam, 0.5), depth);
  const behind: Measure = scaled<string>(build.seam, depth);
  const before: Measure = scaled<string>(difference<never>(1, build.seam), depth);
  const back: Measure = scaled<string>(-0.5, depth);
  const hinge: IObjectPart.Point = [
    scaled<string>(-0.5, width),
    scaled<string>(0.5, height),
    seam,
  ];
  const middle: Measure = sum<string>(seam, scaled<string>(0.5, before));
  return {
    pieces: {
      ...half("back", size, wall, sheet, {
        panel: sum<string>(back, scaled<never>(0.5, wall)),
        rim: sum<string>(back, scaled<string>(0.5, sum<string>(behind, wall))),
        reach: difference<string>(behind, wall),
        matter,
      }),
      ...(lid === undefined
        ? half("lid", size, wall, sheet, {
            panel: difference<string>(scaled<string>(0.5, depth), scaled<never>(0.5, wall)),
            rim: difference<string>(middle, scaled<never>(0.5, wall)),
            reach: difference<string>(before, wall),
            matter,
            on: "lid",
          })
        : {}),
    },
    moves: {
      // About its right edge, so that the free left edge comes forward.
      lid: {
        type: "hinge",
        at: hinge,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, build.opening],
      },
    },
    components:
      lid === undefined
        ? {}
        : { lidPart: { part: lid, on: "lid", at: hinge, sites: { lidEdge: "grip" } } },
    sites: {
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth },
        matter,
      },
      inside: {
        at: [0, wall, sum<string>(back, scaled<string>(0.5, sum<string>(behind, room)))],
        surface: {
          type: "rectangle",
          width: difference<string>(width, scaled<never>(2, wall)),
          depth: difference<string>(behind, room),
        },
        matter,
      },
      mouth: {
        at: [0, scaled<string>(0.5, height), seam],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: difference<string>(width, scaled<never>(2, wall)),
          depth: difference<string>(height, scaled<never>(2, wall)),
        },
      },
      ...(lid === undefined
        ? {
            lidEdge: {
              on: "lid",
              at: [scaled<string>(0.5, width), scaled<string>(0.5, height), middle],
              turn: BAR_LAYS["y+x"].site,
              surface: { type: "rectangle", width: height, depth: before },
              matter,
            } satisfies IObjectPart.ISite,
          }
        : {}),
    },
  };
}

/** One tray of a bag that opens like a book: its panel and the rim round it. */
function half(
  name: "back" | "lid",
  { width, height }: IBagPartBuild["size"],
  wall: number,
  sheet: IBagPartBuild["sheet"],
  tray: Pick<IObjectPart.IPiece, "matter" | "on"> & {
    /** Middle of the panel along the depth. */
    readonly panel: Measure;

    /** Middle and length of the rim along the depth. */
    readonly rim: Measure;
    readonly reach: Measure;
  },
): Record<string, IObjectPart.IPiece> {
  const { panel, rim, reach, ...more } = tray;
  const middle: Measure = scaled<string>(0.5, height);
  const level: IObjectPart.Point = [width, wall, reach];
  const upright: IObjectPart.Point = [wall, difference<string>(height, scaled<never>(2, wall)), reach];
  const side: Measure = difference<string>(scaled<string>(0.5, width), scaled<never>(0.5, wall));
  return sewnWalls({
    [`${name}Panel`]: boxPiece([width, height, wall], { ...more, at: [0, middle, panel] }),
    [`${name}Floor`]: boxPiece(level, { ...more, at: [0, scaled<never>(0.5, wall), rim] }),
    [`${name}Top`]: boxPiece(level, {
      ...more,
      at: [0, difference<string>(height, scaled<never>(0.5, wall)), rim],
    }),
    [`${name}Left`]: boxPiece(upright, { ...more, at: [side, middle, rim] }),
    [`${name}Right`]: boxPiece(upright, {
      ...more,
      at: [scaled<string>(-1, side), middle, rim],
    }),
  }, sheet, name);
}
