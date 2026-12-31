import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { dressModel } from "../detail-forms/dressModel";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { pocket } from "../detail-forms/pocket";
import { ribbed } from "../detail-forms/ribbed";
import { slab } from "../detail-forms/slab";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/**
 * Dress a spacecraft: its panelled cabin, hatch, crew station and engine bells.
 *
 * @param engine The bells' measures, where it has them.
 */
export function dressSpacecraft(
  model: Model,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
  engine: AutoMovieArchetypeSpacecraft.IBuild["engine"] | undefined,
): Model {
  return dressModel(model, detail, ROWS, () => {
    if (engine === undefined) return [];
    const form = bell(engine);
    return ["port", "starboard"].map((side) => ({
      part: `engine-${side}`,
      form,
    }));
  });
}

type Model = IAutoMovieModelDeclaration<AutoMovieArchetypeSpacecraft.Affordance, AutoMovieArchetypeSpacecraft.Dimension>;

const FULL = [-0.5, 0.5] as const;

/** Heat-shield panels over a roof, between ribs across it. */
const plated: IDetailForm.Dress = bodies(
  block([FULL, [-0.5, 0.3], FULL], "z"),
  ...[-0.42, -0.25, -0.08, 0.08, 0.25, 0.42].map((z) =>
    block([[-0.48, 0.48], [0, 0.5], [difference<never>(z, 0.07), sum<never>(z, 0.07)]], "y", 0.3)),
);

/** A hatch leaf: a sunk field with a round light in it, two bars across and a hinge at its foot and head. */
const hatch: IDetailForm.Dress = bodies(
  slab("z", [[-0.4, 0, 1], [0.5, 0, 1]], [
    pocket(-0.4, -0.1, [-0.36, 0.36], [0.02, 0.4], 1),
    pocket(-0.4, -0.1, [-0.36, 0.36], [-0.42, -0.1], 1),
  ]),
  { stud: [[2, 0], [2, 0.1], [1.8, 0.14], [1.6, 0.14], [1.5, 0.05], [0, 0.05]], toward: "-z", at: [0, 0.21, -0.1] },
  ...[-0.4, 0.4].map((y): ICellDress.IBody =>
    block([[-0.5, -0.3], [[y, -0.5], [y, 0.5]], [-0.5, 0]], "z", 0.1)),
);

const ROWS: readonly IDetailForm.Row[] = [
  [/^cabin-deck$/, BODY_DRESS.grooved],
  [
    /^cabin-(port|starboard)$/,
    ribbed(
      "x",
      [
        [-0.5, -0.46],
        [-0.2, -0.17],
        [0.14, 0.17],
        [0.46, 0.5],
      ],
      [-0.33, -0.17, 0, 0.17, 0.33],
    ),
  ],
  [/^cabin-roof$/, plated],
  [
    /^(nose-(sill|brow)|rear-(starboard|port|lintel))$/,
    framed("z", { wide: 0.8 }),
  ],
  [/^windscreen$/, pane("z")],
  [/^hatch-leaf$/, hatch],
  [/-bracket$|^hatch-grip-(bottom|top)$/, BODY_DRESS.cast],
  [/^walkway$/, BODY_DRESS.treadle],
  [/^seat-pan$/, softPad("y")],
  [/^seat-back$/, softPad("z")],
  [/^(seat|console)-base$/, BODY_DRESS.pedestal],
  [/^console-top$/, BODY_DRESS.console],
  [/^(attitude-stick|thrust-lever)$/, WHEEL_DRESS.grip],
];

/** An engine bell that opens fastest behind its throat, with three stiffening rings outside. */
function bell(
  { throat, mouth, length, wall }: AutoMovieArchetypeSpacecraft.IBuild["engine"],
): IDetailForm.Form<AutoMovieArchetypeSpacecraft.Dimension> {
  const flare = difference<AutoMovieArchetypeSpacecraft.Dimension>(mouth, throat);
  const radius = (open: number) => sum(throat, scaled(open, flare));
  const outside = BELL.map(([up, open, ring]) =>
    ({ x: sum(radius(open), scaled<AutoMovieArchetypeSpacecraft.Dimension>(ring, mouth)), y: scaled<AutoMovieArchetypeSpacecraft.Dimension>(up, length) }));
  const inside = BELL.filter(([, , ring]) => ring === 0).map(([up, open]) =>
    ({ x: difference(radius(open), wall), y: scaled<AutoMovieArchetypeSpacecraft.Dimension>(up, length) }));
  return AutoMovieArchetypeSketch.revolve<AutoMovieArchetypeSpacecraft.Dimension>([
    ...outside,
    ...inside.reverse(),
    outside[0]!,
  ]);
}

/**
 * Shares of the length from the throat and of the way from the throat's radius to the
 * mouth's, and how far a ring stands out in shares of the mouth's radius.
 */
const BELL = [
  [0, 0, 0],
  [0.1, 0.16, 0],
  [0.25, 0.38, 0],
  [0.25, 0.38, 0.04],
  [0.28, 0.42, 0.04],
  [0.28, 0.42, 0],
  [0.45, 0.62, 0],
  [0.45, 0.62, 0.04],
  [0.48, 0.65, 0.04],
  [0.48, 0.65, 0],
  [0.7, 0.84, 0],
  [0.7, 0.84, 0.04],
  [0.73, 0.86, 0.04],
  [0.73, 0.86, 0],
  [0.93, 0.97, 0],
  [1, 1, 0],
] as const;
