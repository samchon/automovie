import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCrib } from "../../../models/furniture/AutoMovieArchetypeCrib";
import { BED_BANDS } from "../../bed-geometry/BED_BANDS";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { cornerCopies } from "../mechanism/cornerCopies";
import { cornerGrips } from "../mechanism/cornerGrips";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { rodRow } from "../mechanism/rodRow";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<AutoMovieArchetypeCrib.Dimension, "mass">;

/** Declare a mattress on its support inside four slatted sides between corner posts. */
export function declareCribPart(params: AutoMovieArchetypeCrib.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, sideSlats, endSlats, mass, drawings, ...stated } = params;
  const build = { ...AutoMovieArchetypeCrib.BUILD, ...own };
  const { bar, post, deck, slat } = build;
  const listed: Record<string, PartMeasure> = {};
  for (const [name, figure] of Object.entries(BED_BANDS.crib)) listed[name] = middling(figure);
  const size = sized<Dimension>(listed, stated);
  const { width, length, height, rail, thickness } = size;
  const support: PartMeasure = minus(height, rail);
  const under: PartMeasure = minus(support, deck);
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, length);
  /** The middles of the side and the end frames, which stand outside the mattress. */
  const sideX: PartMeasure = plus(x, times(0.5, bar));
  const endZ: PartMeasure = plus(z, times(0.5, bar));
  const crown: PartMeasure = minus(height, times(0.5, bar));

  const slats = {
    material: "beech", radius: times(0.5, slat), length: minus(rail, bar),
    pitch: plus(build.slatGap, slat), space: "around", ...heft(0.16),
  } as const;
  const side = rodRow({
    ...slats, name: "slatSide", span: length, count: sideSlats, along: "z",
    drawing: drawings?.["body-slatSide"],
  });
  const end = rodRow({
    ...slats, name: "slatEnd", span: width, count: endSlats, drawing: drawings?.["body-slatEnd"],
  });
  const rear = times(-1, z);
  const right = times(-1, x);
  const hold = (sign: 1 | -1) =>
    gripContact(
      length,
      times(0.5, bar),
      [times(sign, sideX), crown, 0],
      facing(sign === 1 ? "+x" : "-x", "+z"),
    );
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          support: blockSolid(
            "beech",
            [times(-1, x), under, times(-1, z)],
            [x, support, z],
            heft(6),
          ),
          mattress: blockSolid(
            "polyurethaneFoam",
            [times(-1, x), support, times(-1, z)],
            [x, plus(support, thickness), z],
            heft(4),
          ),
          post: boxSolid("beech", [post, height, post], [0, 0, 0], {
            copies: cornerCopies(plus(x, times(0.5, post)), plus(z, times(0.5, post)), times(0.5, height)),
            ...heft(1.2),
          }),
          railSide: tubeSolid("beech", [times(0.5, bar), 0], length, [0, 0, 0], {
            turn: facing("+z"),
            copies: {
              left: [sideX, crown, times(-1, z)],
              right: [times(-1, sideX), crown, times(-1, z)],
            },
            ...heft(0.5),
          }),
          railEnd: tubeSolid("beech", [times(0.5, bar), 0], width, [0, 0, 0], {
            turn: facing("+x"),
            copies: {
              front: [times(-1, x), crown, endZ],
              rear: [times(-1, x), crown, times(-1, endZ)],
            },
            ...heft(0.3),
          }),
          baseSide: boxSolid("beech", [bar, deck, length], [0, 0, 0], {
            copies: {
              left: [sideX, minus(support, times(0.5, deck)), 0],
              right: [times(-1, sideX), minus(support, times(0.5, deck)), 0],
            },
            ...heft(0.6),
          }),
          baseEnd: boxSolid("beech", [width, deck, bar], [0, 0, 0], {
            copies: {
              front: [0, minus(support, times(0.5, deck)), endZ],
              rear: [0, minus(support, times(0.5, deck)), times(-1, endZ)],
            },
            ...heft(0.3),
          }),
        },
        sites: {
          top: padContact([width, length], [0, plus(support, thickness), 0], facing("+y")),
          leftRailGrip: hold(1),
          rightRailGrip: hold(-1),
          ...cornerGrips(
            sideX,
            minus(z, build.gripInset),
            minus(support, times(0.5, deck)),
            deck,
            "z",
            times(2, build.gripInset),
          ),
        },
      },
    },
    fixtures: {
      leftSlats: { part: side, by: { at: [sideX, support, rear] } },
      rightSlats: { part: side, by: { at: [times(-1, sideX), support, rear] } },
      frontSlats: { part: end, by: { at: [right, support, endZ] } },
      rearSlats: { part: end, by: { at: [right, support, times(-1, endZ)] } },
    },
    pairs: [
      ["leftRailGrip", "rightRailGrip"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ],
    totalKg: mass ?? AutoMovieArchetypeCrib.REFERENCE.mass,
    drawings,
  });
}
