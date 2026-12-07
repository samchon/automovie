import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { valued } from "./valued";

/**
 * Replace defaults for one occurrence of an act, each with the study or
 * measurement that justifies the new value.
 */
export function defaultsOverride(
  _context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDefault.IOverrides,
): IAutoMovieMotionHumanPreparedPart {
  props.overrides.forEach(
    (item: IAutoMovieMotionHumanDefault.IOverride, i: number): void => {
      if (item.citation.trim() === "")
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `overrides[${i}].citation`,
          value: item.citation,
          feasible: null,
          reason: `the override of ${item.key} cites nothing`,
          fix: "cite the study or measurement the overriding value comes from",
        });
      if (
        props.overrides.some(
          (other: IAutoMovieMotionHumanDefault.IOverride, j: number): boolean =>
            j < i && other.key === item.key,
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `overrides[${i}].key`,
          value: item.key,
          feasible: null,
          reason: `${item.key} is overridden twice`,
          fix: "override each default once",
        });
    },
  );
  return prepareHumanPart({
    defaults: props.overrides.map(
      (
        item: IAutoMovieMotionHumanDefault.IOverride,
      ): IAutoMovieMotionHumanDefault.IUse =>
        valued(AutoMovieMotionHumanDefaults.ENTRIES[item.key], item.value, true, {
          type: "cited",
          citation: item.citation,
        }).use,
    ),
  });
}
