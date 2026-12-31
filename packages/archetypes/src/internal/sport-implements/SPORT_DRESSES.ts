import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { halvedBall } from "../ball-equipment/halvedBall";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { ringForm } from "../detail-forms/ringForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";
import { workedEdge } from "../detail-forms/workedEdge";
import { woundGrip } from "./woundGrip";

const { bar, easedRing } = ROUND_DRESSES;

const WHOLE = [1, 1, 1] as const;

/** The straight run of an outline from one end of the part to the other. */
const RUN = [
  [0, 1],
  [1, 1],
] as const;

/** A rubber sleeve with a narrow ring for every finger's width, as on a cricket bat. */
const RINGED: IDetailForm.Dress = turnedForm([
  [0.92, 0], [1, 0, 0.12],
  ...Array.from({ length: 24 }, (_, ring): IDetailForm.Meridian<IDetailForm.Length<never>> =>
    [
      [1, sum<never>(0.02, scaled<never>(0.04, ring))],
      [0.96, sum<never>(0.027, scaled<never>(0.04, ring))],
      [0.96, sum<never>(0.036, scaled<never>(0.04, ring))],
      [1, sum<never>(0.043, scaled<never>(0.04, ring))],
    ]).flat(),
  [1, 1, -0.12], [0.92, 1],
]);

/** One curved side of a gutter, from its edge down to its floor. */
const FILLET: IDetailForm.Dress = slabForm(
  "z",
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [0.8, 0.98],
    [0.62, 0.5],
    [0.36, 0.02],
    [0.02, -0.42],
    [-0.42, -0.78],
  ],
  RUN,
);

/** A cushion seen from the foot of the table, its nose toward -X, over the rail behind it. */
const CUSHION: IDetailForm.Outline = [
  [-0.6, -1],
  [1, -1],
  [1, 0.8],
  [0.88, 1],
  [-0.96, 1],
  [-1, 0.86],
  [-0.62, -0.3],
];

/** The same outline with its nose toward +X. */
const OPPOSITE: IDetailForm.Outline = CUSHION.map(([u, v]) => [-u, v] as const).reverse();

/** The outline seen along the other axis of the table. */
const across = (outline: IDetailForm.Outline): IDetailForm.Outline =>
  outline.map(([u, v]) => [v, u] as const).reverse();

/** Padding quilted between lines of stitches that run across its length. */
const quilted = (unit: IDetailForm.Axis, lines: number): IDetailForm.Dress => edgedForm("y", unit, 0.4, [
  [0, 0.35], [0, 0.1, 0.1], [0, 0, 0.3],
  ...Array.from({ length: lines }, (_, line) => quotient<never>(sum<never>(line, 1), sum<never>(lines, 1)))
    .flatMap((at) => [[difference<never>(at, 0.02), 0], [at, 0.14], [sum<never>(at, 0.02), 0]] as const),
  [1, 0, -0.3], [1, 0.1, -0.1], [1, 0.35],
]);

/** A panel of thick leather, turned in at its edges where it is sewn to the next one. */
const welted = (axis: IDetailForm.Axis): IDetailForm.Dress =>
  edgedForm(axis, axis, 0.6, [
    [0, 0.5],
    [0.12, 0.2],
    [0.35, 0.03],
    [0.5, 0],
    [0.65, 0.03],
    [0.88, 0.2],
    [1, 0.5],
  ]);

/** A tower of the holder: broad under the boot and over the steel, waisted between them. */
const TOWER: IDetailForm.Dress = edgedForm("y", "x", 0.2, [
  [0, 0.16],
  [0.12, 0.14],
  [0.3, 0.24],
  [0.6, 0.24],
  [0.82, 0.1],
  [0.94, 0],
  [1, 0],
]);

/** A block of foam in a welded cover, whose edges stay sharp however thick it is. */
const FOAM_BLOCK: IDetailForm.Dress = edgedForm("y", "y", 0.05, [
  [0, 0.03],
  [0.02, 0.006],
  [0.05, 0],
  [0.47, 0],
  [0.48, 0.012],
  [0.49, 0],
  [0.95, 0],
  [0.98, 0.006],
  [1, 0.03],
]);

/** The pad that a boot stands on: ribs across the board on a sheet. */
const FOOTBED: IDetailForm.Dress = piecedForm(
  { dress: APPARATUS_DRESSES.sheetY, size: [1, 0.7, 1], at: [0, -0.15, 0] },
  ...Array.from({ length: 5 }, (_, rib): IDetailForm.IPiece => ({
    dress: APPARATUS_DRESSES.sheetY, size: [0.9, 0.4, 0.07], at: [0, 0.3, scaled<never>(0.17, difference<never>(rib, 2))],
  })),
);

/** Toe and heel pieces of a ski binding: a housing over a plate, with the jaw toward the boot. */
const binding = (boot: 1 | -1): IDetailForm.Dress => piecedForm(
  { dress: APPARATUS_DRESSES.sheetY, size: [1, 0.2, 1], at: [0, -0.4, 0] },
  {
    dress: carvedForm("z", [
      [0, 0.5, 0.5, 3],
      [0.12, 0.8, 0.85, 3],
      [0.5, 0.9, 1, 3],
      [0.88, 0.8, 0.85, 3],
      [1, 0.6, 0.6, 3],
    ]),
    size: [0.84, 0.8, 0.66],
    at: [0, 0.1, scaled<never>(-0.16, boot)],
  },
  { dress: APPARATUS_DRESSES.sheetZ, size: [1, 0.22, 0.2], at: [0, 0.12, scaled<never>(0.3, boot)] },
);

/** A wheel of urethane: rounded lips, and a bearing sunk into either face. */
const WHEEL: IDetailForm.Dress = turnedForm([
  [0, 0.12],
  [0.2, 0.12],
  [0.24, 0.2],
  [0.4, 0.2],
  [0.43, 0],
  [0.8, 0],
  [0.94, 0.06],
  [1, 0.2],
  [1, 0.8],
  [0.94, 0.94],
  [0.8, 1],
  [0.43, 1],
  [0.4, 0.8],
  [0.24, 0.8],
  [0.2, 0.88],
  [0, 0.88],
]);

/** The two bushings that a truck tilts on. */
const BUSHINGS: IDetailForm.Dress = turnedForm([
  [0.7, 0],
  [1, 0.08],
  [1, 0.4],
  [0.7, 0.48],
  [0.7, 0.52],
  [1, 0.6],
  [1, 0.92],
  [0.7, 1],
]);

/** A truck under its plate: the hanger with its axle, on two bushings round a kingpin. */
const TRUCK: IDetailForm.Dress = piecedForm(
  { dress: APPARATUS_DRESSES.sheetY, size: [0.42, 0.14, 1], at: [0, 0.43, 0] },
  { dress: BUSHINGS, size: [0.17, 0.56, 0.17], at: [0, 0.1, 0] },
  {
    dress: carvedForm("x", [
      [0, 0.3, 0.34], [0.1, 0.34, 0.38], [0.28, 0.5, 0.62], [0.4, 0.9, 1, 2.4],
      [0.6, 0.9, 1, 2.4], [0.72, 0.5, 0.62], [0.9, 0.34, 0.38], [1, 0.3, 0.34],
    ]),
    size: [0.94, 0.5, 0.42],
    at: [0, -0.2, 0],
  },
  // The axle lies at the bottom of the cell, where the wheels turn.
  { dress: carvedForm("x", [[0, 1, 1], [1, 1, 1]]), size: [1, [0, 0.055], [0, 0.055]], at: [0, [-0.5, 0.0275], 0] },
);

/** Slats side by side across a sled, with a gap for the snow between them. */
const SLATS: IDetailForm.Dress = piecedForm(...Array.from({ length: 5 }, (
  _,
  slat,
): IDetailForm.IPiece => ({
  dress: APPARATUS_DRESSES.sheetY, size: [0.17, 1, 1], at: [scaled<never>(0.2075, difference<never>(slat, 2)), 0, 0],
})));

/** Which form draws each part of the implements of the sports. */
export const SPORT_DRESSES = {
  baseballBat: [
    [/^knob$/, turnedForm([[0.55, 0], [0.86, 0.06], [1, 0.3], [1, 0.7], [0.88, 0.92], [0.6, 1]])],
    [/^handle$/, windings(22, 0.94)],
  ],
  // The floor lies a twentieth of the width under the edges, which stand where a ball rests.
  bowlingLane: [[/Gutter$/, piecedForm(
    { dress: slabForm("z", [[-1, -1], [1, -1], [1, 1], [-1, 1]], RUN), size: [1, [1, -0.05], 1], at: [0, [0, -0.025], 0] },
    { dress: FILLET, size: [0.36, [0, 0.05], 1], at: [0.32, [0.5, -0.025], 0] },
    { dress: FILLET, size: [0.36, [0, 0.05], 1], at: [-0.32, [0.5, -0.025], 0], turn: { y: 180 } },
  )]],
  cricketBat: [[/^handle$/, RINGED]],
  cricketWicket: [
    [/^(left|middle|right)Stump$/, turnedForm([[0.94, 0], [1, 0, 0.12], [1, 1]])],
    [/^(left|right)Bail$/, turnedForm([
      [0.7, 0], [0.9, 0.02], [1, 0.08], [1, 0.16], [0.84, 0.2], [0.84, 0.26], [1, 0.34], [1, 0.66],
      [0.84, 0.74], [0.84, 0.8], [1, 0.84], [1, 0.92], [0.9, 0.98], [0.7, 1],
    ])],
    [/Spigot$/, bar],
  ],
  cue: [
    [/^(butt|shaft)Collar$/, ringForm([
      [1, 0], [1, 0.3], [0.9, 0.34], [0.9, 0.42], [1, 0.46], [1, 0.95], [0.9, 1], [0, 1], [0, 0],
    ])],
    [/^pin$/, turnedForm([
      [1, 0], ...Array.from({ length: 8 }, (_, turn): IDetailForm.Meridian<IDetailForm.Length<never>> =>
        [[1, quotient<never>(sum<never>(turn, 0.3), 10)], [0.8, quotient<never>(sum<never>(turn, 0.75), 10)]]).flat(), [1, 0.83], [1, 0.92], [0.7, 1],
    ])],
    [/^tip$/, turnedForm([[1, 0], [1, 0.52], [0.93, 0.7], [0.76, 0.85], [0.5, 0.95], [0.2, 1], [0, 1]])],
  ],
  cueTable: [
    [/^\w+PocketBag$/, easedRing], [/^\w+BagFloor$/, turnedForm([[0.97, 0], [1, 0.25], [1, 0.75], [0.97, 1]])],
    [/^rail-left/, slabForm("z", CUSHION, RUN)], [/^rail-right/, slabForm("z", OPPOSITE, RUN)],
    [/^rail-foot$/, slabForm("x", across(CUSHION), RUN)], [/^rail-head$/, slabForm("x", across(OPPOSITE), RUN)],
  ],
  fieldHockeyStick: [[/^handle$/, woundGrip(18)]],
  glove: [
    [/^(glove|back|strap|thumbPalm|thumbBack)$/, welted("y")], [/^(outerEdge|innerEdge|thumbEdge)$/, welted("x")],
    [/^(thumbHeel|crotch)$/, welted("z")],
  ],
  golfClub: [
    [/^grip$/, turnedForm([
      [0.72, 0], [0.74, 0, 0.04], ...Array.from({ length: 20 }, (
        _,
        ring,
      ) => {
        const at = sum<never>(0.04, scaled<never>(0.042, ring));
        const swell = sum<never>(0.74, scaled<never>(0.011, ring));
        const groove = difference<never>(swell, 0.04);
        return [
          [swell, at], [groove, sum<never>(at, 0.012)],
          [groove, sum<never>(at, 0.024)], [swell, sum<never>(at, 0.036)],
        ] as const;
      }).flat(), [0.97, 0.9], [1, 1, -0.4], [1, 1, -0.1], [0.9, 1], [0.16, 1],
    ])],
    [/^hosel$/, turnedForm([[1, 0], [1, 0.8], [0.94, 0.82], [0.94, 0.84], [1, 0.86], [0.9, 1]])],
  ],
  hammerThrow: [
    [/^head$/, piecedForm(
      { dress: halvedBall([
        [0, 0], [0.1305, 0.0086], [0.2588, 0.0341], [0.3827, 0.0761], [0.5, 0.134], [0.7071, 0.2929],
        [0.866, 0.5], [0.9659, 0.7412], [1, 1],
      ]), size: WHOLE },
      // The socket of the swivel lies in the top of the head.
      { dress: turnedForm([[0.8, 0], [1, 0.3], [1, 0.8], [0.8, 1]]), size: [0.24, 0.06, 0.24], at: [0, 0.47, 0] },
    )],
    [/^handle$/, turnedForm([
      [0.6, 0], [0.9, 0, 0.3], [1, 0.1], [0.86, 0.24], [0.94, 0.5], [0.86, 0.76], [1, 0.9], [0.9, 1, -0.3], [0.6, 1],
    ])],
  ],
  iceHockeyStick: [[/^shaft$/, edgedForm("y", "z", 0.22, [
    // The finished depth includes the tape. Recess the seams beneath the knob.
    [0, 0], [0.86, 0], [0.8602, 0.05], [0.865, 0.02], [0.985, 0.02], [0.9852, 0], [1, 0, -0.1], [1, 0.05],
  ])]],
  iceSkate: [
    [/^holder-/, TOWER],
    // The sole follows the heel and toe arcs. Leave a welt above the tread.
    [/^boot$/, workedEdge("z", [
      [0, 0], [0.08, 0], [0.12, 0.04], [0.72, 0.04], [0.75, 0.016],
      [0.82, 0.016], [0.86, 0.06], [0.97, 0.06], [1, 0.09],
    ])],
  ],
  javelin: [[/^cord$/, windings(26, 0.93)]],
  kendoKote: [[/^cuff$/, ringForm([
    [0.6, 0], [1, 0, 0.4],
    ...[0.2, 0.4, 0.6, 0.8].flatMap((at) => [[1, difference<never>(at, 0.03)], [0.8, at], [1, sum<never>(at, 0.03)]] as const),
    [1, 1, -0.4], [0.6, 1], [0, 1], [0, 0],
  ])], [/^thumbTip$/, bar]],
  kendoMen: [
    [/^(sideBar|middleBar)/, bar], [/^shoulder/, quilted("x", 7)], [/^throatFlap$/, quilted("z", 3)],
  ],
  kendoTare: [[/^belt/, quilted("z", 2)], [/Flap/, quilted("z", 6)]],
  lacrosseCrosse: [[/^shaft$/, ribbedForm(8, [[0, 1]], [
    [0, 1, 1], [0.975, 1, 1], [0.9755, 1.14, 1.14], [0.996, 1.14, 1.14], [1, 1, 1],
  ])]],
  landingMat: [[/^(bed|leftPad|rightPad)$/, FOAM_BLOCK]],
  padelCourt: [[/^\w+Post$/, APPARATUS_DRESSES.tubeY]],
  poloMallet: [[/^head$/, turnedForm([
    [0, 0], [0.38, 0, 0.075], [0.71, 0, 0.29], [0.92, 0, 0.62], [1, 0, 1], [1, 0.3], [0.96, 0.305], [0.96, 0.33], [1, 0.335],
    [1, 0.665], [0.96, 0.67], [0.96, 0.695], [1, 0.7], [1, 1, -1], [0.92, 1, -0.62], [0.71, 1, -0.29], [0.38, 1, -0.075], [0, 1],
  ])]],
  relayBaton: [[/^tube$/, ringForm([
    // The wall is rolled in at both ends.
    [0.55, 0], [0.9, 0, 0.12], [1, 0, 0.5], [1, 1, -0.5], [0.9, 1, -0.12], [0.55, 1], [0, 1, -0.4], [0, 0, 0.4],
  ])]],
  runnerSled: [[/^deck$/, SLATS], [/^steeringBar$/, APPARATUS_DRESSES.sheetY], [/Knee/, APPARATUS_DRESSES.sheetZ]],
  shot: [[/^shot$/, halvedBall([
    // A plug closes the hole that the shot is filled through.
    [0, 0], [0.24, 0], [0.26, 0.05], [0.28, 0.05], [0.3, 0.0461], [0.3827, 0.0761], [0.5, 0.134], [0.6088, 0.2066],
    [0.7071, 0.2929], [0.7934, 0.3912], [0.866, 0.5], [0.9239, 0.6173], [0.9659, 0.7412], [0.9914, 0.8695], [1, 1],
  ])]],
  skateboard: [[/^deck$/, edgedForm("z", "y", 0.25, [[0, 0], [1, 0]])], [/^truck-/, TRUCK], [/^wheel-/, WHEEL]],
  ski: [[/^toe-piece$/, binding(-1)], [/^heel-piece$/, binding(1)]],
  snowboard: [
    [/^(front|rear)Binding$/, FOOTBED],
    [/-highback$/, plateForm("x", [
      [-1, -0.8], [0.5, -1], [0.85, -0.8], [1, -0.45], [1, 0.45], [0.85, 0.8], [0.5, 1], [-1, 0.8],
    ])],
  ],
  // The top of the tin slopes toward the court, so that a ball on it cannot come back as from a wall.
  squashCourt: [[/^tin$/, slabForm("x", [[-1, -1], [0.9, -1], [1, 0.94], [1, 1], [-1, 1]], RUN)]],
  // Foiled fins: thickest inside, thin all round. Their roots stay sunk in the board.
  surfboard: [[/^fin/, workedEdge("z", [
    [0, 0.6], [0.15, 0.35], [0.35, 0.12], [0.5, 0], [0.65, 0.12], [0.85, 0.35], [1, 0.6],
  ])]],
  throwingCircle: [[/^rim$/, easedRing], [/^stopFoot$/, APPARATUS_DRESSES.sheetY]],
  transitionRack: [[/^bar$/, APPARATUS_DRESSES.beadedBar]],
  vaultingTable: [[/^base$/, APPARATUS_DRESSES.sheetY]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
