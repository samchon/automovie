import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { crowned } from "../detail-forms/crowned";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slab } from "../detail-forms/slab";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { BODY_DRESS } from "./BODY_DRESS";
import { FOIL } from "./FOIL";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** A post turned between its foot flange and the ball under the rail. */
const stanchion: IDetailForm.Dress = turnedForm([
  [1.7, 0],
  [1.7, 0.02],
  [1, 0.03],
  [0.84, 0.08],
  [0.84, 0.4],
  [1.1, 0.46],
  [1.1, 0.5],
  [0.84, 0.56],
  [0.76, 0.86],
  [1, 0.9],
  [1, 1],
]);

/** A mast with its iron bands and the truck on its head. */
const mast: IDetailForm.Dress = turnedForm([
  [1.2, 0],
  [1.2, 0.012],
  [1, 0.016],
  [1, 0.3],
  [1.06, 0.302],
  [1.06, 0.308],
  [1, 0.31],
  [1, 0.62],
  [1.06, 0.622],
  [1.06, 0.628],
  [1, 0.63],
  [1, 0.945],
  [0.6, 0.955],
  [0.5, 0.985],
  [0.85, 0.988],
  [0.85, 0.996],
  [0.5, 1],
]);

/** A yard that narrows to both of its arms from the bands beside the mast. */
const yard: IDetailForm.Dress = turnedForm([
  [0.5, 0],
  [0.55, 0.01],
  [0.8, 0.15],
  [0.96, 0.35],
  [1, 0.46],
  [1.08, 0.462],
  [1.08, 0.47],
  [1, 0.472],
  [1, 0.528],
  [1.08, 0.53],
  [1.08, 0.538],
  [1, 0.54],
  [0.96, 0.65],
  [0.8, 0.85],
  [0.55, 0.99],
  [0.5, 1],
]);

/** The wheel's pedestal: a post with rolled corners between its foot and its overhanging head. */
const pedestal: IDetailForm.Dress = bodies(
  block(
    [
      [-0.5, 0.5],
      [-0.5, -0.44],
      [-0.5, 0.5],
    ],
    "y",
    0.06,
  ),
  slab("y", [
    [-0.46, 0.05, 0.12],
    [0.46, 0.05, 0.12],
  ]),
  block(
    [
      [-0.5, 0.5],
      [0.3, 0.5],
      [-0.5, 0.5],
    ],
    "y",
    0.08,
  ),
);

/** A turned spoke, thickest in its middle. */
const spoke: IDetailForm.Dress = turnedForm([
  [1, 0],
  [1, 0.14],
  [0.76, 0.18],
  [1.3, 0.4],
  [1.4, 0.5],
  [1.3, 0.6],
  [0.76, 0.82],
  [1, 0.86],
  [1, 1],
]);

/** The rim of the wheel with a handle beyond it in the line of each spoke. */
const rim = (spokes: number): IDetailForm.Dress => piecedForm(
  { dress: ROUND_DRESSES.ring, size: [1, 1, 1] },
  {
    dress: turnedForm([
      [0.6, 0],
      [0.6, 0.2],
      [0.8, 0.26],
      [1, 0.5],
      [0.92, 0.8],
      [0.7, 0.96],
      [0.4, 1],
    ]),
    size: [0.045, [0, 0.13], 0.045],
    at: [0.555, 0, 0],
    turn: { z: -90 },
    round: [spokes],
  },
);

/** A horn of a lock, round at its free end. */
const horn: IDetailForm.Dress = turnedForm([
  [0.7, 0],
  [1, 0, 0.3],
  [1, 1, -0.7],
  [0.87, 1, -0.33],
  [0.5, 1, -0.07],
  [0, 1],
]);

/** The loom of an oar, which narrows to its blade. */
const loom: IDetailForm.Dress = turnedForm([
  [1, 0],
  [1, 0.32],
  [1.08, 0.322],
  [1.08, 0.4],
  [1, 0.402],
  [0.72, 0.96],
  [0.72, 1],
]);

/**
 * What the fittings of a ship show in high detail. Its rails are plain round bars, which show
 * nothing more. Design choices.
 *
 * @param spokes How many spokes its steering wheel has.
 */
export function shipDress(spokes: number): readonly IDetailForm.Row[] {
  return [
    [/^post-/, stanchion],
    [/^mast-/, mast],
    [/^yard-/, yard],
    [/^helm-pedestal$/, pedestal],
    [/^helm-rim$/, rim(spokes)],
    [/^helm-rim-rim$/, WHEEL_DRESS.collar],
    [/^helm-hub$/, WHEEL_DRESS.collar],
    [/^helm-spoke$/, spoke],
    [
      /^rudder-blade$/,
      slabForm("y", FOIL, [
        [0, 0.94],
        [0.03, 1],
        [0.97, 1],
        [1, 0.94],
      ]),
    ],
    [/^tiller-grip$/, ROUND_DRESSES.contouredGrip],
    [/^wheelhouse-roof$/, crowned("z", [-0.3, 0, 0.3])],
    [/^wheelhouse-front$/, framed("z", 0.12)],
    [/^wheelhouse-window$/, pane("z")],
    [/^wheelhouse-side-/, framed("x", 0.12)],
    [/^wheelhouse-pillar-/, BODY_DRESS.column],
    [/^bench-support-/, BODY_DRESS.pedestal],
    [/^bench-/, roundedBox(0.2)],
    [/^oar-/, loom],
    [/^grip-/, ROUND_DRESSES.contouredGrip],
    [/^blade-port$/, blade(1)],
    [/^blade-starboard$/, blade(-1)],
    [/^lock-.*-horn-/, horn],
  ];
}

/** The blade of an oar from its neck to its rounded tip. */
const blade = (out: 1 | -1): IDetailForm.Dress => {
  const outline = [
    [-1, -0.36],
    [-0.8, -0.44],
    [-0.5, -0.78],
    [0.2, -0.96],
    [0.92, -1],
    [1, -0.86],
    [1, 0.86],
    [0.92, 1],
    [0.2, 0.96],
    [-0.5, 0.78],
    [-0.8, 0.44],
    [-1, 0.36],
  ] as const;
  return plateForm(
    "z",
    out === 1 ? outline : outline.map(([x, y]) => [-x, y] as const).reverse(),
  );
};
