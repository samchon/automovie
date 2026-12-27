import type {
  IAutoMovieHumanError,
  IAutoMovieHumanSkinMark,
  IAutoMovieHumanSkinSites,
} from "@automovie/interface";

import { HUMAN_SKIN_MARK_FORMS } from "./HUMAN_SKIN_MARK_FORMS";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import type { IHumanParameterRange } from "./IHumanParameterRange";
import { copyHumanParameterForm } from "./copyHumanParameterForm";

/** A share of a full density on one place. */
const SHARE: IHumanParameterRange & { readonly optional: true } = {
  type: "range",
  min: 0,
  max: 1,
  optional: true,
};

/** Every kind of skin mark shares the same fields. */
export const HUMAN_PARAMETER_SKIN_MARK: IHumanParameterGroup & {
  readonly fields: IHumanParameterLayout<IAutoMovieHumanSkinMark>;
  readonly optional: true;
} = {
  type: "group", optional: true, fields: {
    amount: { type: "range", min: 0, max: 1 },
    seed: { type: "range", min: 0, max: 0xffffffff, integer: true, optional: true },
    sizeMm: { type: "range", min: 0.5, max: 200, optional: true },
    contrast: { type: "range", min: 0, max: 1, optional: true },
    sites: {
      type: "group", optional: true, fields: {
        forehead: SHARE, nose: SHARE, cheeks: SHARE, perioral: SHARE, scalp: SHARE, neck: SHARE,
        chest: SHARE, back: SHARE, abdomen: SHARE, arms: SHARE, hands: SHARE, legs: SHARE, feet: SHARE,
      } satisfies IHumanParameterLayout<IAutoMovieHumanSkinSites>,
    },
    placed: {
      type: "record", optional: true,
      read: (
        input: unknown,
        path: string,
        errors: IAutoMovieHumanError[],
      ): unknown =>
        copyHumanParameterForm(input, HUMAN_SKIN_MARK_FORMS.placed, path, errors),
    },
  },
};
