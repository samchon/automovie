import type {
  IAutoMovieBuiltEnvironmentSupportStatus,
  IAutoMovieBuiltPlacementBounds,
  IAutoMovieBuiltSupportResult,
} from "@automovie/interface";

import {
  AutoMovieEngineSupportTolerance,
} from "../../architecture/AutoMovieEngineSupportTolerance";
import { AutoMovieEngineProp } from "../../film/AutoMovieEngineProp";
import {
  environmentPlacementBounds,
} from "../built-placement/environmentPlacementBounds";
import type { IResolvedSupport } from "./IResolvedSupport";
import { resolveSupport } from "./resolveSupport";

export function environmentSupportStatus(
  props: IAutoMovieBuiltEnvironmentSupportStatus.IProps,
): IAutoMovieBuiltSupportResult {
  const tolerance: number =
    props.query.tolerance ?? AutoMovieEngineSupportTolerance;
  if (tolerance < 0)
    throw new RangeError(
      `building support tolerance must be non-negative, but was ${String(tolerance)}`,
    );
  const subject: IAutoMovieBuiltPlacementBounds | null =
    environmentPlacementBounds({
      environment: props.environment,
      target: props.query.subject,
    });
  const support: IResolvedSupport | null = resolveSupport(
    props.environment,
    props.query.support,
    subject,
  );
  const unresolved: ("subject" | "support")[] = [];
  if (subject === null) unresolved.push("subject");
  if (support === null) unresolved.push("support");
  if (subject === null || support === null)
    return {
      status: "unresolved",
      gap: null,
      unresolved,
      subjectBasis: subject?.basis ?? null,
      supportBasis: support?.basis ?? null,
    };
  if (props.query.kind === "suspended")
    return {
      status: "suspended",
      gap: null,
      unresolved,
      subjectBasis: subject.basis,
      supportBasis: support.basis,
    };
  const gap: number | null = AutoMovieEngineProp.propSupportGap({
    face: support.face,
    bounds: subject,
  });
  return {
    status:
      gap === null
        ? "not-over-support"
        : Math.abs(gap) <= tolerance
          ? "resting"
          : gap > 0
            ? "floating"
            : "sunk",
    gap,
    unresolved,
    subjectBasis: subject.basis,
    supportBasis: support.basis,
  };
}
