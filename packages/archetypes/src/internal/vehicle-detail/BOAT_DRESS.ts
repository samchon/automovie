import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { plateForm } from "../detail-forms/plateForm";
import { pocket } from "../detail-forms/pocket";
import { slab } from "../detail-forms/slab";
import { slabForm } from "../detail-forms/slabForm";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { FOIL } from "./FOIL";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** A moulded pan with a hollow for the hips under its raised rear rim. */
const pan: IDetailForm.Dress = bodies(
  slab(
    "y",
    [
      [-0.5, 0.12, 0.25],
      [0.5, 0, 0.25],
    ],
    [pocket(0, 0.5, [-0.4, 0.4], [-0.38, 0.34], 0.3)],
  ),
);

/** A rower's seat with the two openings under the hip bones. */
const slidingSeat: IDetailForm.Dress = bodies(
  slab(
    "y",
    [
      [-0.5, 0.4, 2],
      [0, 0, 2],
      [0.5, 0.2, 2],
    ],
    [
      ...[-0.2, 0.2].map((x) => pocket(-0.5, 0.5, [difference<never>(x, 0.09), sum<never>(x, 0.09)], [-0.2, 0.12], 0.8)),
    ],
  ),
);

/** The blade of a scull from its neck to its cut end, whose lower edge is the fuller one. */
const scullBlade = (out: 1 | -1): IDetailForm.Dress => {
  const outline = [
    [-1, -0.2],
    [-0.72, -0.62],
    [-0.35, -0.92],
    [0.1, -1],
    [0.98, -0.94],
    [1, -0.88],
    [1, 0.8],
    [0.96, 0.86],
    [0.2, 1],
    [-0.3, 0.86],
    [-0.7, 0.5],
    [-1, 0.2],
  ] as const;
  return plateForm(
    "z",
    out === 1 ? outline : outline.map(([x, y]) => [-x, y] as const).reverse(),
  );
};

/** A board that cuts the water with its fore edge. */
const foil: IDetailForm.Dress = slabForm("y", FOIL, [
  [0, 0.82, 0.7],
  [0.05, 0.96, 1],
  [0.12, 1, 1],
  [1, 1, 1],
]);

/** Two cheeks of a rope block with the sheave between them. */
const ropeBlock: IDetailForm.Dress = bodies(
  ...[[-0.36, -0.14], [0.14, 0.36]].map(([from, to]) =>
    block([[from!, to!], [-0.5, 0.5], [-0.34, 0.34]], "x", 0.32)),
  { stud: [[0.4, 0], [0.32, 0.08], [0.32, 0.2], [0.4, 0.28]], toward: "x", at: [-0.14, 0, 0] },
  { stud: [[0.09, 0], [0.09, 0.84], [0.05, 0.88]], toward: "x", at: [-0.44, 0, 0] },
);

/** What a kayak shows on its fittings in high detail. */
const kayak: readonly IDetailForm.Row[] = [
  [/^seat-pan$/, pan],
  [/^seat-back$/, softPad("z")],
  [/Foot-plate$/, BODY_DRESS.treadle],
];

/** What a double scull shows. */
const doubleScull: readonly IDetailForm.Row[] = [
  [
    /^fin$/,
    plateForm("x", [
      [1, -1],
      [1, 1],
      [-0.9, -0.1],
      [-1, -0.25],
      [-1, -0.7],
    ]),
  ],
  [/-seat$/, slidingSeat],
  [/-footplate$/, BODY_DRESS.treadle],
  [/Left-blade$/, scullBlade(-1)],
  [/Right-blade$/, scullBlade(1)],
  [/-grip$/, WHEEL_DRESS.grip],
];

/** What a dinghy shows. */
const dinghy: readonly IDetailForm.Row[] = [
  [/^(rudder-blade|daggerboard)$/, foil],
  [/^rudder-head$/, BODY_DRESS.cast],
  [/^sheet-block$/, ropeBlock],
  [/^tiller-extension$/, WHEEL_DRESS.foam],
];

/** What the fittings of small boats show in high detail. Design choices. */
export const BOAT_DRESS = { kayak, doubleScull, dinghy } as const;
