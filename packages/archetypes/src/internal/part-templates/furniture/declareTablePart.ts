import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeTable } from "../../../models/furniture/AutoMovieArchetypeTable";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { cornerCopies } from "../mechanism/cornerCopies";
import { cornerGrips } from "../mechanism/cornerGrips";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { prefixed } from "../mechanism/prefixed";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<AutoMovieArchetypeTable.Dimension, "mass">;
type Size = Readonly<Record<Dimension, PartMeasure>>;

/** The named table whose reference gives the open sizes of a table of stated parts. */
const ALIKE = { legs: "dining", pedestals: "altar", base: "counter" } as const;

/** Declare a top at its height and the legs, pedestals or hollow base that carry it. */
export function declareTablePart(params: AutoMovieArchetypeTable.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "dining", form, size: name, mass, drawings, ...stated } = params;
  const { support } = form ?? AutoMovieArchetypeTable.FORMS[kind];
  const like: AutoMovieArchetypeTable.Kind = form === undefined ? kind : ALIKE[support];
  const { mass: usual, ...reference } = AutoMovieArchetypeTable.REFERENCE[like];
  const listed: Readonly<Record<string, Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>>> =
    AutoMovieArchetypeTable.SIZES[like] ?? { only: {} };
  // Keep required dimensions present while the draw reports a name from another catalogue.
  const standard = like === "serviceCounter" ? "length36" : like === "pupilDesk" ? "height25" : "only";
  const figures = listed[name ?? standard] ?? listed[standard];
  const size: Size = sized<Dimension>({ ...reference, ...figures }, stated);
  const { length, depth, height } = size;
  const under: PartMeasure = minus(height, size.top);
  const x: PartMeasure = times(0.5, length);
  const z: PartMeasure = times(0.5, depth);
  const lifts = grips(support, size);
  const table = declareMechanismPart({
    members: {
      body: {
        solids: {
          top: blockSolid("oak", [times(-1, x), under, times(-1, z)], [x, height, z], heft(3)),
          ...SUPPORTS[support](size, under),
        },
        sites: {
          top: padContact([length, depth], [0, height, 0], facing("+y")),
          stack: padContact([length, depth], [0, height, 0], facing("+y")),
          face: edgeContact(length, [0, height, z], facing("+y")),
          back: edgeContact(length, [0, height, times(-1, z)], facing("+y", "-x")),
          left: edgeContact(depth, [x, height, 0], facing("+y", "-z")),
          right: edgeContact(depth, [times(-1, x), height, 0], facing("+y", "+z")),
          perchEdge: seatContact([length, size.perchDepth], [0, height, z]),
          ...lifts,
        },
      },
    },
    pairs: [
      ["left", "right"],
      ...(support === "base"
        ? []
        : ([
            ["frontLeftGrip", "frontRightGrip"],
            ["rearLeftGrip", "rearRightGrip"],
          ] as const)),
    ],
    totalKg: mass ?? usual,
    drawings,
  });
  if (name === undefined) return table;
  // The compiler checks the stated size against this form's own catalogue.
  return {
    ...table,
    uses: {
      ...table.uses,
      [table.base]: {
        ...table.uses[table.base]!,
        draw: {
          family: like,
          units: {},
          choices: {
            size: { value: name, options: Object.fromEntries(Object.keys(listed).map((key) => [key, {}])) },
          },
        },
      },
    },
  };
}

const BOX = ["left", "right", "back", "front", "bottom", "roof"] as const;

const SUPPORTS: Readonly<
  Record<
    AutoMovieArchetypeTable.IForm["support"],
    (size: Size, under: PartMeasure) => Readonly<Record<string, IPartSolid>>
  >
> = {
  legs: (size, under) => ({
    leg: tubeSolid("oak", [times(0.5, size.leg), 0], under, [0, 0, 0], {
      copies: cornerCopies(
        minus(times(0.5, size.length), size.legInset),
        minus(times(0.5, size.depth), size.legInset),
        0,
      ),
      ...heft(0.25),
    }),
  }),
  pedestals: (size, under) => {
    const outer: PartMeasure = minus(times(0.5, size.length), size.pedestalInset);
    const inner: PartMeasure = minus(outer, size.pedestalWidth);
    const half: PartMeasure = times(0.5, size.pedestalDepth);
    const hollow = (low: PartMeasure, high: PartMeasure): Readonly<Record<string, IPartSolid>> =>
      caseSolids("oak", [low, 0, times(-1, half)], [high, under, half], size.panel, BOX, heft(0.4));
    return {
      ...prefixed("pedestalLeft", hollow(inner, outer)),
      ...prefixed("pedestalRight", hollow(times(-1, outer), times(-1, inner))),
    };
  },
  base: (size, under) =>
    prefixed(
      "base",
      caseSolids(
        "oak",
        [times(-0.5, size.length), 0, times(-0.5, size.depth)],
        [times(0.5, size.length), under, minus(times(0.5, size.depth), size.knee)],
        size.panel,
        BOX,
        heft(0.6),
      ),
    ),
};

/** Where the edge of the top is free from below: past the legs, or past the pedestals. */
function grips(
  support: AutoMovieArchetypeTable.IForm["support"],
  size: Size,
): Readonly<Record<string, IPartContact>> {
  if (support === "base") return {};
  const middle: PartMeasure = minus(size.height, times(0.5, size.top));
  const x: PartMeasure = times(0.5, size.length);
  const z: PartMeasure = times(0.5, size.depth);
  const free: PartMeasure = times(2, size.gripOffset);
  return support === "legs"
    ? cornerGrips(
        minus(x, size.gripInset),
        minus(z, plus(size.legInset, size.gripOffset)),
        middle,
        size.top,
        "z",
        free,
      )
    : cornerGrips(
        minus(x, size.gripOffset),
        minus(z, size.gripInset),
        middle,
        size.top,
        "x",
        free,
      );
}
