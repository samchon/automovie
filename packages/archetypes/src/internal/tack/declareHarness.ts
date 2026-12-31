import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { measureQuadruped } from "../quadruped-anatomy/measureQuadruped";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_ENDS } from "./HARNESS_ENDS";
import { HARNESS_HEAD } from "./HARNESS_HEAD";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";
import { placeTackAxis } from "./placeTackAxis";
import { placeTackBack } from "./placeTackBack";
import { placeTackBeside } from "./placeTackBeside";
import { placeTackFlank } from "./placeTackFlank";
import { placeTackMouth } from "./placeTackMouth";
import { placeTackRump } from "./placeTackRump";

/**
 * The driving harness: breast collar and neck strap, driving saddle with tugs,
 * terrets and girth, backstrap and crupper, breeching on its hip straps, and the
 * bridle with blinkers and a bit.
 */
export function declareHarness(
  d: ITackWearer,
  harness: AutoMovieArchetypeEquid.IHarness,
): ITackForm {
  const { body } = d;
  const {
    strap: radius,
    pad,
    terret,
    ring,
    blinker,
    segments,
    breechingDrop,
  } = harness;
  const strap = { color: d.colors.harness, share: 0 } as const;
  const metal = { color: d.colors.metal, share: 0 } as const;
  // From the head's middle to the strap that lies on its side.
  const beside = sum(
    measureQuadruped(body.head.radius, d.withersHeight),
    radius,
  );
  const last = MEASURE.less(segments, 1);
  const { blinker: blinkerThickness, neckStrap, girth, bit, tug } = d.fit.harness;
  /** The collar's facets below the neck strap on each side, at least one. */
  const below = MEASURE.most(1, { function: "floor", of: MEASURE.plus(MEASURE.times(segments, neckStrap), 0.5) });
  const poll = { part: "head", align: { y: "min" }, axes: "model" } as const;
  const collar: ITackForm.Bound<IAutoMovieModelAnchor> = {
    part: "leftForeHumerus",
    align: { y: "min" },
    ...UPRIGHT,
  };
  const breeching: ITackForm.Bound<IAutoMovieModelAnchor> = {
    ...placeTackRump({ y: MEASURE.times(-1, breechingDrop) }),
    ...UPRIGHT,
  };
  /**
   * The girth's end, its stated angle round the barrel up from its widest
   * point. The section's angle runs from its `+X`, the equid's left,
   * toward its local `+Z`, which points down; the girth's plane gives the place
   * along the trunk.
   */
  const billet = (sign: number): ITackForm.Bound<IAutoMovieModelAnchor> => ({
    part: "trunk",
    station: { at: 0.5, angle: sign > 0 ? MEASURE.times(-1, girth) : MEASURE.less(girth, 180) },
  });
  const sides = HARNESS_SIDES.map(([side, sign]) => {
    const left: boolean = sign > 0;
    /** A width out to this side. */
    const out = (x: number): ITackForm.Bound<number> =>
      MEASURE.times(sign, x);
    /** Beside the head on this side. */
    const aside = scaled(sign, beside);
    const toward = { x: sign, y: 0, z: 0 };
    /** A curved strap's end on this side, for one that begins on the left. */
    const endOf = (id: string): ITackForm.Bound<IAutoMovieModelAnchor> => ({
      part: { path: [id], feature: left ? 0 : last },
      align: { y: left ? "min" : "max" },
    });
    const bars: IAutoMovieModelDeclaration.IBind<IBarRow, string>[] = [
      {
        // From its share of the collar, over the neck ahead of the withers.
        id: `neck-strap-${side}`,
        ...strap,
        radius,
        from: {
          part: { path: ["collar"], feature: left ? MEASURE.less(below, 1) : MEASURE.less(segments, below) },
          align: { y: left ? "max" : "min" },
        },
        to: {
          part: "neck",
          align: { y: "min", z: "min" },
          offset: { z: MEASURE.times(-1, radius) },
        },
      },
      {
        id: `crown-${side}`,
        ...strap,
        radius,
        from: { ...poll, offset: { y: beside } },
        to: { ...poll, offset: { x: aside } },
      },
      {
        id: `cheek-${side}`,
        ...strap,
        radius,
        from: { ...poll, offset: { x: aside } },
        to: { part: `bit-${side}` },
      },
    ];
    const straps: ITackForm.Bound<IAutoMovieModelElement>[] = [
      {
        // From just behind the elbow to the shoulder joint's plane.
        id: `collar-${side}`,
        ...strap,
        shape: {
          type: "strap",
          round: "trunk",
          plane: collar,
          toward,
          from: { part: `${side}ForeRadius`, align: { y: "min" } },
          to: endOf("collar"),
          radius,
          segments: 1,
        },
      },
      {
        // From the stifle back to the hindquarters.
        id: `breeching-${side}`,
        ...strap,
        shape: {
          type: "strap",
          round: "trunk",
          plane: breeching,
          toward,
          from: { part: `${side}HindTibia`, align: { y: "min" } },
          to: endOf("breeching"),
          radius,
          segments: 1,
        },
      },
      {
        id: `hip-${side}`,
        ...strap,
        shape: {
          type: "strap",
          round: "hindquarters",
          plane: {
            ...placeTackRump(),
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
          toward,
          from: { part: "crupper", align: { y: "min" } },
          to: endOf("breeching"),
          radius,
          segments: 2,
        },
      },
    ];
    const ball = (
      id: string,
      size: ITackForm.Bound<number>,
      look: typeof strap | typeof metal,
      parent: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>,
    ): {
      part: ITackForm.Bound<IAutoMovieModelElement>;
      connection: IAutoMovieModelDeclaration.IBind<IAutoMovieModelConnection, string>;
    } => ({
      part: { id, ...look, shape: { type: "sphere", radius: size } },
      connection: { parent, child: { part: id } },
    });
    const balls = [
      ball(HARNESS_ENDS.draft[side], ring, metal, {
        part: `collar-${side}`,
        align: { y: "min" },
      }),
      ball(HARNESS_ENDS.ring[side], ring, metal, {
        part: `neck-strap-${side}`,
      }),
      ball(HARNESS_ENDS.terret[side], ring, metal, {
        part: "pad",
        align: { y: "min" },
        offset: { x: out(terret.x), y: terret.rise },
      }),
      ball(
        `tug-${side}`,
        MEASURE.times(tug, ring),
        strap,
        placeTackFlank(d.saddleBehind, sign, { x: out(radius) }),
      ),
      ball(
        HARNESS_ENDS.bit[side],
        ring,
        metal,
        placeTackMouth(d, aside),
      ),
    ];
    return {
      parts: [
        ...declareBars<string>(bars),
        ...straps,
        ...balls.map(({ part }) => part),
        {
          id: `blinker-${side}`,
          ...strap,
          shape: {
            type: "box",
            width: blinkerThickness,
            height: blinker.height,
            depth: blinker.length,
          },
        } satisfies IAutoMovieModelElement,
      ],
      connections: [
        ...balls.map(({ connection }) => connection),
        {
          parent: {
            part: `cheek-${side}`,
            station: { at: blinker.along },
            offset: { x: out(radius) },
            ...UPRIGHT,
          },
          child: { part: `blinker-${side}` },
        },
      ],
      sites: [
        ...(
          [
            ["Draft", "draft"],
            ["Bit", "bit"],
            ["Ring", "ring"],
            ["Terret", "terret"],
          ] as const
        ).map(
          ([name, end]) =>
            ({
              id: `${side}${name}`,
              at: { part: HARNESS_ENDS[end][side], ...UPRIGHT },
            }) as const,
        ),
        // Where a shaft lies in the tug, against the barrel.
        { id: `${side}Tug`, at: placeTackFlank(d.saddleBehind, sign) } as const,
      ],
    };
  });
  return {
    ...measureTack("harness", { breechingDrop }),
    parts: [
      {
        id: "pad",
        ...strap,
        shape: {
          type: "box",
          width: pad.width,
          height: pad.thickness,
          depth: pad.length,
        },
      },
      {
        id: "collar",
        ...strap,
        shape: {
          type: "strap",
          round: "trunk",
          plane: collar,
          toward: { x: 0, y: 0, z: 1 },
          from: { part: "leftForeHumerus", align: { y: "min" } },
          to: { part: "rightForeHumerus", align: { y: "min" } },
          radius,
          segments,
        },
      },
      {
        id: "girth",
        ...strap,
        shape: {
          type: "strap",
          round: "trunk",
          plane: { part: "pad", facing: { out: { x: 0, y: 0, z: 1 } } },
          toward: { x: 0, y: -1, z: 0 },
          from: billet(1),
          to: billet(-1),
          radius,
          segments,
        },
      },
      {
        id: "breeching",
        ...strap,
        shape: {
          type: "strap",
          round: "hindquarters",
          plane: breeching,
          toward: { x: 0, y: 0, z: -1 },
          from: placeTackBeside(placeTackRump(), 1),
          to: placeTackBeside(placeTackRump(), -1),
          radius,
          segments,
        },
      },
      ...declareBars([
        {
          // From the top of the croup down to the tail's root.
          id: "crupper",
          ...strap,
          radius,
          from: {
            part: "hindquarters",
            cast: {
              from: placeTackRump(),
              toward: { x: 0, y: 1, z: 0 },
              stop: "exit",
            },
            ...UPRIGHT,
            offset: { y: radius },
          },
          to: {
            part: "hindquarters",
            nearest: { part: "tail", align: { y: "min" } },
            reach: { y: radius },
          },
        },
        {
          id: "bit",
          ...metal,
          radius: MEASURE.times(bit, ring),
          from: { part: "bit-left" },
          to: { part: "bit-right" },
        },
      ]),
      ...sides.flatMap(({ parts }) => parts),
    ],
    connections: [
      {
        parent: placeTackBack(),
        child: { part: "pad", align: { y: "min" } },
      },
      ...sides.flatMap(({ connections }) => connections),
    ],
    fits: [
      {
        parts: [
          "collar",
          "collar-left",
          "collar-right",
          "neck-strap-left",
          "neck-strap-right",
          HARNESS_ENDS.draft.left,
          HARNESS_ENDS.draft.right,
          HARNESS_ENDS.ring.left,
          HARNESS_ENDS.ring.right,
        ],
        depth: larger(radius, ring),
      },
      {
        parts: ["pad", HARNESS_ENDS.terret.left, HARNESS_ENDS.terret.right],
        depth: ring,
      },
      {
        parts: [
          "crown-left",
          "crown-right",
          "cheek-left",
          "cheek-right",
          HARNESS_ENDS.bit.left,
          HARNESS_ENDS.bit.right,
          "bit",
        ],
        depth: larger(radius, ring),
      },
      ...HARNESS_SIDES.map(([side]) => ({
        parts: [`cheek-${side}`, `blinker-${side}`],
        depth: larger(radius, MEASURE.times(0.5, blinkerThickness)),
      })),
      {
        parts: [
          "breeching",
          "breeching-left",
          "breeching-right",
          "hip-left",
          "hip-right",
          "crupper",
        ],
        depth: radius,
      },
    ],
    lines: [
      {
        id: "backstrap",
        ...strap,
        from: {
          part: "pad",
          align: { y: "min", z: "min" },
          offset: { y: radius },
        },
        to: { part: "crupper", align: { y: "min" } },
        radius,
      },
    ],
    sites: [
      {
        id: "hitch",
        at: placeTackAxis(d.saddleBehind),
      },
      {
        // The hump's top is at the height of the withers, and its front over the
        // shoulder joints.
        id: "withers",
        at: { part: "withers", align: { y: "max", z: "max" }, ...UPRIGHT },
      },
      {
        id: "buttock",
        at: {
          part: "hindquarters",
          cast: {
            from: placeTackRump(),
            toward: { x: 0, y: 0, z: -1 },
            stop: "exit",
          },
          ...UPRIGHT,
        },
      },
      ...sides.flatMap(({ sites }) => sites),
    ],
    carried: {
      head: HARNESS_HEAD,
      hindquarters: [
        "crupper",
        "breeching",
        "breeching-left",
        "breeching-right",
        "hip-left",
        "hip-right",
      ],
    },
  };
}
