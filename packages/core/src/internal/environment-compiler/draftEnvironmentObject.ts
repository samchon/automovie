import type {
  IAutoMovieConstraintValidation,
  IAutoMovieEnvironmentObject,
  IAutoMovieSpace,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieCoreProductionValidation } from "../../validation/AutoMovieCoreProductionValidation";
import { of } from "../rigid-transforms/transform/of";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "./IEnvironmentDraftContext";
import type { IEnvironmentForm } from "./IEnvironmentForm";
import type { IEnvironmentModel } from "./IEnvironmentModel";
import type { IEnvironmentScope } from "./IEnvironmentScope";
import type { IEnvironmentStep } from "./IEnvironmentStep";
import { describeEnvironmentFrame } from "./describeEnvironmentFrame";
import { describeEnvironmentId } from "./describeEnvironmentId";
import { keyEnvironmentResult } from "./keyEnvironmentResult";
import { placeEnvironmentSpace } from "./placeEnvironmentSpace";

/** Draft one standing model with its joints, sites and stated frames as anchors. */
export function draftEnvironmentObject(
  content: IAutoMovieEnvironmentObject,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  const { space, prop } = content;
  const read: IEnvironmentModel | null = context.model(content.model, "model");
  if (space !== undefined) {
    const report: IAutoMovieConstraintValidation =
      AutoMovieCoreProductionValidation.validateSpace({ space });
    if (!report.success)
      for (const error of report.errors)
        context.report({
          kind: "site",
          axis: "space",
          path: `space ${error.path}`,
          value: error.value,
          reason: error.reason,
          fix: error.fix,
        });
  }
  if (read === null) return null;

  const { model } = read;
  const anchors: Map<string, IAutoMovieTransform> = new Map(
    (model.affordances ?? []).map(({ id, frame }) => [id, frame]),
  );
  for (const [name, frame] of Object.entries(content.anchors ?? {})) {
    const local: IAutoMovieTransform = of(frame.position, frame.rotation);
    const bad: string | null = anchors.has(name)
      ? `the model already has a joint or site "${name}"`
      : (name
          .split("/")
          .map(describeEnvironmentId)
          .find((reason: string | null): boolean => reason !== null) ??
        describeEnvironmentFrame(local));
    if (bad === null) anchors.set(name, local);
    else
      context.report({
        kind: "parameter",
        axis: `anchors.${name}`,
        value: frame,
        reason: bad,
        fix: "state a free name, finite metres and a unit quaternion",
      });
  }
  return {
    anchors,
    expand: ({ entry, name, report }: IEnvironmentScope): IEnvironmentStep[] => {
      const origin: string = keyEnvironmentResult("anchor", entry);
      return [
        {
          id: keyEnvironmentResult("form", entry),
          needs: [{ id: origin, path: "model" }],
          run: (results): IEnvironmentForm | undefined => {
            const frame: IAutoMovieTransform = results(origin);
            const placed: IAutoMovieSpace | null | undefined =
              space === undefined
                ? undefined
                : placeEnvironmentSpace(name, space, frame, report);
            if (placed === null) return undefined;
            return {
              placements: [
                {
                  node: name,
                  model,
                  frame,
                  ...(prop === undefined ? {} : { prop }),
                },
              ],
              ...(placed === undefined ? {} : { spaces: [placed] }),
            };
          },
        },
      ];
    },
  };
}
