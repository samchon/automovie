import type {
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeLoad } from "../../../models/furniture/AutoMovieArchetypeLoad";
import { LOAD_SACK_BUILD } from "../../furniture-geometry/LOAD_SACK_BUILD";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passedOn } from "../mechanism/passedOn";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Size = Readonly<Record<"length" | "height" | "depth", PartMeasure>>;

/** Declare an open crate with a hole through each end, or a filled sack taken by its ends. */
export function declareLoadPart(params: AutoMovieArchetypeLoad.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "crate", build: own, edge, load = 0, mass, squeeze, drawings, ...stated } = params;
  const { mass: usual, ...reference } = AutoMovieArchetypeLoad.REFERENCE[kind];
  const size: Size = sized<keyof Size>(reference, stated);
  const { length, height, depth } = size;
  const x: PartMeasure = times(0.5, length);
  const crate: boolean = kind === "crate";
  const build = { ...AutoMovieArchetypeLoad.CRATE_BUILD, ...own };
  const { wall, hole } = build;
  const grip = (sign: 1 | -1) =>
    crate
      ? // Under the lip over the hole, in the middle of the board.
        ledgeContact(
          hole.width,
          wall,
          [times(sign, minus(x, times(0.5, wall))), minus(height, hole.drop), 0],
          facing(sign === 1 ? "+x" : "-x", "+z"),
        )
      : ledgeContact(
          depth,
          height,
          [times(sign, x), times(0.5, height), 0],
          facing(sign === 1 ? "+x" : "-x", "+z"),
        );
  const assembly: IAutoMoviePartAssembly = declareMechanismPart({
    members: {
      body: {
        solids: crate ? boards(size, build) : sack(size, edge ?? LOAD_SACK_BUILD.edge, squeeze),
        sites: {
          leftGrip: grip(1),
          rightGrip: grip(-1),
          top: padContact([length, depth], [0, height, 0], facing("+y")),
        },
      },
    },
    pairs: [["leftGrip", "rightGrip"]],
    ...(crate && {
      groups: [{
        index: "payload",
        enabled: { operator: ">", left: load, right: 0 },
        count: { name: "payload", value: 1, least: 1, reason: "The weighed contents occupy one cavity." },
        atFirst: memberGroup({
          members: {
            body: {
              solids: {
                contents: {
                  ...blockSolid(
                    "pine",
                    [plus(times(-1, x), wall), wall, plus(times(-0.5, depth), wall)],
                    [
                      minus(x, wall),
                      minus(height, plus(hole.drop, hole.height)),
                      minus(times(0.5, depth), wall),
                    ],
                  ),
                  weight: { type: "measured", kg: load },
                },
              },
            },
          },
        }),
      }],
    }),
    totalKg: crate ? plus(mass ?? usual, load) : mass ?? usual,
    drawings,
  });
  return passedOn(assembly, {
    draw: {
      family: "load",
      units: { load: "kg" },
      fixed: { load },
      constraints: [
        {
          terms: { load: 1 },
          minimum: 0,
          ...(crate ? {} : { maximum: 0 }),
          reason: crate
            ? "Crate contents mass must not be negative."
            : "A filled sack carries its contents in mass.",
        },
      ],
    },
  });
}

/** A floor and two sides between two ends, each end of four boards round its hole. */
function boards(size: Size, { wall, hole }: AutoMovieArchetypeLoad.ICrateBuild): Readonly<Record<string, IPartSolid>> {
  const x: PartMeasure = times(0.5, size.length);
  const z: PartMeasure = times(0.5, size.depth);
  const lip: PartMeasure = minus(size.height, hole.drop);
  const sill: PartMeasure = minus(lip, hole.height);
  const half: PartMeasure = times(0.5, hole.width);
  const end = (side: "Left" | "Right"): Readonly<Record<string, IPartSolid>> => {
    const low: PartMeasure = side === "Left" ? minus(x, wall) : times(-1, x);
    const high: PartMeasure = side === "Left" ? x : plus(times(-1, x), wall);
    const board = (
      from: readonly [PartMeasure, PartMeasure],
      to: readonly [PartMeasure, PartMeasure],
      kg: number,
    ): IPartSolid =>
      blockSolid("pine", [low, from[0], from[1]], [high, to[0], to[1]], heft(kg));
    return {
      [`end${side}Sill`]: board([0, times(-1, z)], [sill, z], 3),
      [`end${side}Lip`]: board([lip, times(-1, z)], [size.height, z], 0.4),
      [`end${side}Fore`]: board([sill, half], [lip, z], 0.2),
      [`end${side}Rear`]: board([sill, times(-1, z)], [lip, times(-1, half)], 0.2),
    };
  };
  return {
    ...caseSolids(
      "pine",
      [plus(times(-1, x), wall), 0, times(-1, z)],
      [minus(x, wall), size.height, z],
      wall,
      ["back", "front", "bottom"],
      heft(6),
    ),
    ...end("Left"),
    ...end("Right"),
  };
}

/** A block whose four long edges are rounded along its depth. */
function sack(
  size: Size,
  edge: PartMeasure,
  squeeze: IAutoMovieModelYieldSqueeze | undefined,
): Readonly<Record<string, IPartSolid>> {
  const x: PartMeasure = times(0.5, size.length);
  const rear: PartMeasure = times(-0.5, size.depth);
  const fore: PartMeasure = times(0.5, size.depth);
  const inner: PartMeasure = minus(x, edge);
  const crown: PartMeasure = minus(size.height, edge);
  const cloth: IPartSolid["material"] = "polypropylene";
  return {
    belly: {
      ...blockSolid(
        cloth,
        [times(-1, inner), 0, rear],
        [inner, size.height, fore],
        heft(16),
      ),
      ...(squeeze === undefined ? {} : { yields: squeeze }),
    },
    sideLeft: blockSolid(cloth, [inner, edge, rear], [x, crown, fore], heft(1)),
    sideRight: blockSolid(cloth, [times(-1, x), edge, rear], [times(-1, inner), crown, fore], heft(1)),
    edge: tubeSolid(cloth, [edge, 0], size.depth, [0, 0, 0], {
      turn: facing("+z"),
      copies: {
        lowerLeft: [inner, edge, rear],
        lowerRight: [times(-1, inner), edge, rear],
        upperLeft: [inner, crown, rear],
        upperRight: [times(-1, inner), crown, rear],
      },
      ...heft(0.5),
    }),
  };
}
