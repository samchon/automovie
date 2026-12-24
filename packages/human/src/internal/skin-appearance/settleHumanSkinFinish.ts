import type {
  IAutoMovieHumanOwnSkinMark,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPlacedSkinMark,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieHumanSkinMark,
  IAutoMovieHumanSkinMarks,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";

/**
 * Bring an authored skin into the ranges that can be drawn, and name what was changed.
 *
 * A number outside its range takes the nearest one inside, and an iris of an
 * unknown colour becomes brown, the commonest one.
 *
 * @param pigmentation Authored pigment.
 * @param finish Authored finish of the skin.
 */
export function settleHumanSkinFinish(
  pigmentation: IAutoMovieHumanPigmentation | undefined,
  finish: IAutoMovieHumanSkinAppearance | undefined,
): {
  readonly pigmentation: IAutoMovieHumanPigmentation | undefined;
  readonly finish: IAutoMovieHumanSkinAppearance | undefined;
  readonly findings: readonly IHumanAppearanceFinding[];
} {
  const findings: IHumanAppearanceFinding[] = [];
  return {
    pigmentation: pigmentation && settlePigment(pigmentation),
    finish: finish && settleFinish(finish),
    findings,
  };

  function settlePigment(
    input: IAutoMovieHumanPigmentation,
  ): IAutoMovieHumanPigmentation {
    const drawn: IAutoMovieHumanPigmentation = settleHumanFields(
      "pigmentation",
      input,
      {
        melanin: [0, 0.5],
        eumelaninShare: [0, 1],
        haemoglobin: [0.001, 0.32],
      },
      findings,
    );
    if (Object.hasOwn(HUMAN_IRIS_PALETTE, input.iris)) return drawn;
    findings.push({
      path: "pigmentation.iris",
      reason: `${input.iris} is no known colour, and brown is drawn.`,
    });
    return { ...drawn, iris: "brown" };
  }

  function settleFinish(
    input: IAutoMovieHumanSkinAppearance,
  ): IAutoMovieHumanSkinAppearance {
    const drawn: IAutoMovieHumanSkinAppearance = settleHumanFields(
      "skin",
      seed("skin", input),
      {
        oiliness: SHARE,
        wrinkles: SHARE,
        pores: SHARE,
        flush: SHARE,
        eyeShade: SHARE,
      },
      findings,
    );
    const { marks }: IAutoMovieHumanSkinAppearance = drawn;
    return { ...drawn, ...(marks && { marks: settleMarks(marks) }) };
  }

  function settleMarks(
    { own, ...kinds }: IAutoMovieHumanSkinMarks,
  ): IAutoMovieHumanSkinMarks {
    return {
      ...Object.fromEntries((Object.entries(kinds) as [string, IAutoMovieHumanSkinMark | undefined][])
        .map(([name, mark]): [string, IAutoMovieHumanSkinMark | undefined] =>
          [name, mark && settleMark(`skin.marks.${name}`, mark, {})])) as IAutoMovieHumanSkinMarks,
      ...(own && {
        own: own.map((mark: IAutoMovieHumanOwnSkinMark, i: number): IAutoMovieHumanOwnSkinMark =>
          settleMark(`skin.marks.own[${i}]`, mark, OWN)),
      }),
    };
  }

  function settleMark<Mark extends IAutoMovieHumanSkinMark>(
    path: string,
    mark: Mark,
    more: Readonly<Record<string, readonly [number, number]>>,
  ): Mark {
    const drawn: Mark = settleHumanFields(
      path, seed(path, mark), { amount: SHARE, contrast: SHARE, sizeMm: SIZE, ...more }, findings,
    );
    return {
      ...drawn,
      ...(drawn.sites && {
        sites: settleHumanFields(
          `${path}.sites`, drawn.sites, Object.fromEntries(Object.keys(drawn.sites).map((
            place,
          ) => [place, SHARE])), findings,
        ),
      }),
      ...(drawn.placed && {
        placed: drawn.placed.map((one: IAutoMovieHumanPlacedSkinMark, i: number): IAutoMovieHumanPlacedSkinMark =>
          settleHumanFields(`${path}.placed[${i}]`, one, { sizeMm: SIZE }, findings)),
      }),
    };
  }

  /** A seed is a whole number of 32 bits. */
  function seed<Group extends { seed?: number }>(
    path: string,
    group: Group,
  ): Group {
    if (group.seed === undefined || group.seed === group.seed >>> 0)
      return group;
    findings.push({
      path: `${path}.seed`,
      reason: `${group.seed} is no unsigned 32-bit number, and ${group.seed >>> 0} is drawn.`,
    });
    return { ...group, seed: group.seed >>> 0 };
  }
}

/** Range of a share. */
const SHARE: readonly [number, number] = [0, 1];

/** Range of the diameter of a mark, millimetres. */
const SIZE: readonly [number, number] = [0.5, 200];

/** Ranges of what a kind of its own states beside the fields of every kind. */
const OWN: Readonly<Record<string, readonly [number, number]>> = {
  perSquareCm: [0, 40],
  melanin: [-0.5, 0.5],
  blood: [-0.32, 0.32],
  edge: SHARE,
  uneven: [0, 0.9],
  heightMm: [-5, 5],
};
