import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The outline of a haft seen from the edge: the flat sides' share at shares of its height. */
type Waist = readonly (readonly [at: number, flat: number])[];

/** An oval haft wound with cord, leather over cord or wire. */
const wound = (
  rings: number,
  floor: number,
  waist: Waist,
): IDetailForm.Dress => {
  const flat = (at: number): number => {
    const upper: number = waist.findIndex(
      ([place], index) => index > 0 && place >= at,
    );
    const [[from, low], [to, high]] = [waist[upper - 1]!, waist[upper]!];
    return low + ((at - from) / (to - from)) * (high - low);
  };
  const round = (at: number, share: number): IDetailForm.Station => [
    at,
    share,
    share * flat(at),
  ];
  return carvedForm("y", [
    round(0, 1),
    round(0.03, 1),
    ...Array.from({ length: rings }, (_, ring) => [
      round(0.04 + (0.92 * ring) / rings, floor),
      round(0.04 + (0.92 * (ring + 0.3)) / rings, 0.98),
      round(0.04 + (0.92 * (ring + 0.7)) / rings, 0.98),
    ]).flat(),
    round(0.96, floor),
    round(0.97, 1),
    round(1, 1),
  ]);
};

/** A flat haft wound crosswise, which leaves a diamond between every two bands. */
const CROSSED = piecedForm(
  { dress: carvedForm("y", [[0, 0.95, 0.8, 3], [0.35, 0.9, 0.76, 3], [1, 0.98, 0.82, 3]]), size: [1, 1, 1] },
  { dress: carvedForm("y", [[0, 1, 0.94, 3], [1, 1, 0.96, 3]]), size: [1, 0.05, 1], at: [0, 0.475, 0] },
  ...[-1, 1].flatMap((side) => [-1, 1].flatMap((lean) => Array.from({ length: 12 }, (
    _,
    index,
  ) => ({
    dress: easedForm(0.3),
    size: [0.16, [0, 0.2], 0.95],
    at: [0.4 * side, -0.46 + (0.9 * (index + 0.5)) / 12, 0],
    turn: { x: 38 * lean },
  } as const)))),
);

/** Half of a cross guard from its end to its middle: the arms swell to blocks at the ends and at the blade. */
const ARM: readonly IDetailForm.Station[] = [
  [0, 0.6, 0.6, 2.4],
  [0.012, 0.92, 0.92, 2.4],
  [0.05, 1, 1, 2.4],
  [0.09, 0.9, 0.9, 2.4],
  [0.125, 0.62, 0.66, 2.6],
  [0.3, 0.64, 0.72, 3],
  [0.4, 0.74, 0.86, 4],
  [0.43, 0.98, 1, 6],
];

const CROSS = carvedForm("z", [
  ...ARM,
  [0.5, 1, 1, 6],
  ...[...ARM].reverse().map(([at, u, v, power]): IDetailForm.Station => [1 - at, u, v, power]),
]);

/** An oval plate for a guard that is broad for its length. */
const PLATE = carvedForm("y", [
  [0, 0.95, 0.92, 2.6],
  [0.2, 1, 1, 2.6],
  [0.8, 1, 1, 2.6],
  [1, 0.95, 0.92, 2.6],
]);

/** A forged disc with a raised rim and a collar at the blade. */
const DISC = turnedForm([
  [0, 0],
  [0.44, 0],
  [0.46, 0.2],
  [0.86, 0.2],
  [0.89, 0],
  [0.96, 0],
  [1, 0.2],
  [1, 0.8],
  [0.96, 1],
  [0.89, 1],
  [0.86, 0.8],
  [0.46, 0.8],
  [0.44, 1],
  [0, 1],
]);

const LEATHER: Waist = [
  [0, 0.82],
  [0.25, 0.7],
  [0.45, 0.78],
  [0.5, 0.84],
  [0.55, 0.78],
  [0.8, 0.8],
  [1, 0.9],
];
const PALM: Waist = [
  [0, 0.8],
  [0.25, 0.72],
  [0.6, 0.84],
  [1, 0.86],
];

/** A ball between a neck at the haft and a button at its end. */
const BALL = turnedForm([
  [0, 0],
  [0.24, 0],
  [0.28, 0.05],
  [0.22, 0.1],
  [0.5, 0.14],
  [0.85, 0.3],
  [1, 0.5],
  [0.9, 0.7],
  [0.6, 0.84],
  [0.42, 0.88],
  [0.42, 0.94],
  [0.5, 0.96],
  [0.5, 1],
  [0, 1],
]);

/** A flat cap over the end of the haft. */
const CAP = carvedForm("y", [
  [0, 0.82, 0.72, 2.8],
  [0.25, 0.97, 0.88, 2.8],
  [0.6, 1, 0.92, 2.8],
  [1, 1, 0.92, 2.8],
]);

const HILTS: Readonly<Record<AutoMovieArchetypeSword.Kind, Readonly<Record<"grip" | "pommel", IDetailForm.Dress>>>> = {
  longsword: {
    grip: wound(16, 0.94, LEATHER),
    // A stopper that widens toward its end, under a small block.
    pommel: turnedForm([
      [0, 0], [0.36, 0], [0.42, 0.06], [0.5, 0.08], [0.76, 0.12], [0.96, 0.24], [1, 0.38], [0.84, 0.62], [0.56, 0.84],
      [0.46, 0.9], [0.46, 1], [0, 1],
    ]),
  },
  armingSword: {
    grip: wound(10, 0.94, PALM),
    // A wheel whose two faces rise to a flat boss.
    pommel: piecedForm({
      dress: carvedForm("x", [
        [0, 0.5, 0.5], [0.08, 0.56, 0.56], [0.2, 0.6, 0.6], [0.24, 0.9, 0.9], [0.36, 1, 1], [0.64, 1, 1],
        [0.76, 0.9, 0.9], [0.8, 0.6, 0.6], [0.92, 0.56, 0.56], [1, 0.5, 0.5],
      ]),
      size: [0.66, 1, 1],
    }),
  },
  sabre: {
    grip: wound(9, 0.92, PALM),
    pommel: carvedForm("y", [
      [0, 0.5, 0.45, 2.4], [0.1, 0.86, 0.74, 2.4], [0.35, 1, 0.86, 2.4], [0.7, 0.96, 0.84, 2.4], [1, 0.84, 0.8, 2.4],
    ]),
  },
  katana: { grip: CROSSED, pommel: CAP },
  rapier: { grip: wound(26, 0.95, PALM), pommel: BALL },
  dagger: { grip: wound(12, 0.94, PALM), pommel: BALL },
  knife: { grip: wound(14, 0.95, PALM), pommel: CAP },
};

/** What the hilt of a blade shows. The blade's own part is ground to its edges as it is. */
export function swordDress(
  kind: AutoMovieArchetypeSword.Kind,
  { guard, guardForm, guardWidth }: Readonly<AutoMovieArchetypeSword.IShape>,
): readonly IDetailForm.Row[] {
  return [
    [/^grip$/, HILTS[kind].grip],
    [/^pommel$/, HILTS[kind].pommel],
    ...(guardForm === "cup"
      ? []
      : [[/^guard$/, guardForm === "disc" ? DISC : guard > 4 * guardWidth ? CROSS : PLATE] as const]),
  ];
}
