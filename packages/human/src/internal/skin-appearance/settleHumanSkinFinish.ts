import type {
  IAutoMovieHumanPigmentation,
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
    const { freckles, moles, acne, marks }: IAutoMovieHumanSkinAppearance = drawn;
    return {
      ...drawn,
      ...(freckles && {
        freckles: settleHumanFields("skin.freckles", freckles, { density: [0, 40], diameterMm: [2, 6], contrast: SHARE }, findings),
      }),
      ...(moles && {
        moles: settleHumanFields("skin.moles", moles, { count: [0, 200], diameterMm: [1, 6], contrast: SHARE }, findings),
      }),
      ...(acne && {
        acne: settleHumanFields("skin.acne", acne, { density: [0, 10], diameterMm: [3, 10], severity: SHARE }, findings),
      }),
      ...(marks && { marks: settleMarks(marks) }),
    };
  }

  function settleMarks(
    marks: IAutoMovieHumanSkinMarks,
  ): IAutoMovieHumanSkinMarks {
    return Object.fromEntries((Object.entries(marks) as [string, IAutoMovieHumanSkinMark | undefined][])
      .map(([name, mark]): [string, IAutoMovieHumanSkinMark | undefined] => {
        if (mark === undefined) return [name, mark];
        const path: string = `skin.marks.${name}`;
        const drawn: IAutoMovieHumanSkinMark = settleHumanFields(
          path, seed(path, mark), { amount: SHARE, contrast: SHARE, sizeMm: [0.5, 200] }, findings,
        );
        return [name, drawn.sites === undefined ? drawn : {
          ...drawn,
          sites: settleHumanFields(
            `${path}.sites`, drawn.sites, Object.fromEntries(Object.keys(drawn.sites).map((
              place,
            ) => [place, SHARE])), findings,
          ),
        }];
      })) as IAutoMovieHumanSkinMarks;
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
