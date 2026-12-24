import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { runWay } from "./runWay";
import { walkWay } from "./walkWay";

/** The person `a` goes a way by the act `goes` and stands where it ends. */
export function wayCase(name: string, { goes, rest = 0.6, stands, persons = [], also = () => [], ...company }: wayCase.IShown): IStagedCase {
  return companyCase(name, {
    ...company, seconds: goes.lasts + rest, persons: [{ id: "a", moves: true, ...(stands === undefined ? {} : { at: stands }) }, ...persons],
    does: () => [goes.act(), ...wayCase.comes(goes), ...also()],
  });
}
export namespace wayCase {
  /** An act that carries a person somewhere. */
  export interface IGoes {
    readonly act: () => IAutoMovieStagingGroup;

    /** Who goes. */
    readonly person: string;

    /** Moment at which the person is there, and seconds from the begin of the staging to it. */
    readonly ends: string;
    readonly lasts: number;

    /** To the left, up and ahead of where the person stood, and what that is counted in. */
    readonly to: Required<Pick<walkWay.IPlace, "x" | "y" | "z">>;
    readonly by: walkWay.IBy;
  }

  /** What there is beside the way. */
  export interface IShown extends Pick<companyCase.ICompany, "things" | "boxes" | "misses"> {
    readonly goes: IGoes;

    /** Seconds of standing after it. */
    readonly rest?: number;

    /** The ground below the person at the begin. The origin when absent. */
    readonly stands?: companyCase.IPerson["at"];

    /** Persons beside `a`. */
    readonly persons?: readonly companyCase.IPerson[];

    /** Further acts and promises. */
    readonly also?: () => readonly IAutoMovieStagingStatement[];
  }

  /** A walk. */
  export function walks(walk: Parameters<typeof walkWay.walks>[0]): IGoes {
    return { act: () => walkWay.walks(walk), person: walk.person ?? "a", ends: `${walk.id ?? "goes"}/land${walk.steps.length}`, lasts: walkWay.lasts(walk), to: walkWay.ends(walk.steps), by: walk.by };
  }

  /** A run whose last steps are slow, and the stop. */
  export function runs(run: Parameters<typeof runWay.stops>[0]): IGoes {
    const { x = 0, z } = run.steps.at(-1)!;
    return { act: () => runWay.stops(run), person: run.person ?? "a", ends: `${run.id ?? "goes"}/stands`, lasts: runWay.lasts(run) + runWay.HALT, to: { x, y: 0, z }, by: run.by ?? "scene" };
  }

  /** The hips are where the way ends. */
  export function comes({ person, ends, to, by }: IGoes): readonly IAutoMovieStagingStatement[] {
    const hips = onPart(person);
    const far = (length: number) => (by === "scene" ? length : limbs.leg(length, person));
    return ([["left", seen.LEFT, to.x], ["up", seen.UP, to.y], ["ahead", seen.AHEAD, to.z]] as const).map(([word, along, length]) => promised(
      `${person} comes ${word} as far as sent`, here(), at(ends), { type: "distance", from: held(hips, STAGE_START), to: hips, along }, { least: far(length - WITHIN), most: far(length + WITHIN) },
    ));
  }
}

/** Metres or legs about the place at which a person stands there. */
const WITHIN: number = 0.06;
