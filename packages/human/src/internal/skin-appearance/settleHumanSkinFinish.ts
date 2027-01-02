import type {
  IAutoMovieHumanEyeAppearance,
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
        melanin: MELANIN,
        eumelaninShare: SHARE,
        haemoglobin: HAEMOGLOBIN,
        epidermisMm: [0.01, 1],
        oxygenation: SHARE,
      },
      findings,
    );
    const { left, right }: NonNullable<IAutoMovieHumanPigmentation["eyes"]> = input.eyes ?? {};
    return {
      ...drawn,
      iris: settleIris("pigmentation.iris", input.iris),
      ...(input.eyes && {
        eyes: {
          ...(left && { left: settleEye("pigmentation.eyes.left", left) }),
          ...(right && { right: settleEye("pigmentation.eyes.right", right) }),
        },
      }),
    };
  }

  function settleEye(
    path: string,
    input: IAutoMovieHumanEyeAppearance,
  ): IAutoMovieHumanEyeAppearance {
    const drawn: IAutoMovieHumanEyeAppearance = settleHumanFields(
      path,
      settleSeed(path, input),
      EYE,
      findings,
    );
    return {
      ...drawn,
      ...(drawn.iris && { iris: settleIris(`${path}.iris`, drawn.iris) }),
    };
  }

  function settleIris(
    path: string,
    iris: IAutoMovieHumanPigmentation["iris"],
  ): IAutoMovieHumanPigmentation["iris"] {
    const known: boolean = typeof iris === "string"
      ? Object.hasOwn(HUMAN_IRIS_PALETTE, iris)
      : SWATCH.test(iris.outer) && SWATCH.test(iris.inner);
    if (known) return iris;
    findings.push({
      path,
      reason: `${typeof iris === "string" ? iris : `${iris.outer} and ${iris.inner}`} is no known colour, and brown is drawn.`,
    });
    return "brown";
  }

  function settleFinish(
    input: IAutoMovieHumanSkinAppearance,
  ): IAutoMovieHumanSkinAppearance {
    const drawn: IAutoMovieHumanSkinAppearance = settleHumanFields(
      "skin",
      settleSeed("skin", input),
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
      ...Object.fromEntries(
        (Object.entries(kinds) as [string, IAutoMovieHumanSkinMark | undefined][]).map(
          ([name, mark]): [string, IAutoMovieHumanSkinMark | undefined] => [
            name,
            mark && settleMark(`skin.marks.${name}`, mark, {}),
          ],
        ),
      ) as IAutoMovieHumanSkinMarks,
      ...(own && {
        own: own.map(
          (mark: IAutoMovieHumanOwnSkinMark, i: number): IAutoMovieHumanOwnSkinMark =>
            settleMark(`skin.marks.own[${i}]`, mark, OWN),
        ),
      }),
    };
  }

  function settleMark<Mark extends IAutoMovieHumanSkinMark>(
    path: string,
    mark: Mark,
    more: Readonly<Record<string, readonly [number, number]>>,
  ): Mark {
    const drawn: Mark = settleHumanFields(
      path,
      settleSeed(path, mark),
      { amount: SHARE, contrast: SHARE, sizeMm: SIZE, ...more },
      findings,
    );
    return {
      ...drawn,
      ...(drawn.sites && {
        sites: settleHumanFields(
          `${path}.sites`,
          drawn.sites,
          Object.fromEntries(Object.keys(drawn.sites).map((place: string): [string, readonly [number, number]] => [place, SHARE])),
          findings,
        ),
      }),
      ...(drawn.placed && {
        placed: drawn.placed.map(
          (one: IAutoMovieHumanPlacedSkinMark, i: number): IAutoMovieHumanPlacedSkinMark =>
            settleHumanFields(`${path}.placed[${i}]`, one, { sizeMm: SIZE }, findings),
        ),
      }),
    };
  }

  function settleSeed<Group extends { seed?: number }>(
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

const MELANIN: readonly [number, number] = [0, 0.5];
const HAEMOGLOBIN: readonly [number, number] = [0.001, 0.32];
const SHARE: readonly [number, number] = [0, 1];
const SWATCH: RegExp = /^#[0-9A-Fa-f]{6}$/u;
const EYE: Readonly<Record<string, readonly [number, number]>> = {
  fibers: [8, 1000],
  contrast: SHARE,
  ring: SHARE,
  limbalWidth: SHARE,
  limbalDarkness: SHARE,
  vessels: [0, 400],
  redness: [0, 4],
};
const SIZE: readonly [number, number] = [0.5, 200];
const OWN: Readonly<Record<string, readonly [number, number]>> = {
  perSquareCm: [0, 40],
  melanin: [-MELANIN[1], MELANIN[1]],
  blood: [-HAEMOGLOBIN[1], HAEMOGLOBIN[1]],
  edge: SHARE,
  uneven: [0, 0.9],
  heightMm: [-5, 5],
};
