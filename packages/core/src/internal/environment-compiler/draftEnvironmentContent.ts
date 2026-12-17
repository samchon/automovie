import type { IAutoMovieEnvironmentEntry } from "@automovie/interface";

import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "./IEnvironmentDraftContext";
import { draftEnvironmentMass } from "./draftEnvironmentMass";
import { draftEnvironmentObject } from "./draftEnvironmentObject";

/** Draft a content by the service of its type. */
export function draftEnvironmentContent(
  content: IAutoMovieEnvironmentEntry["content"],
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  switch (content.type) {
    case "object":
      return draftEnvironmentObject(content, context);
    case "mass":
      return draftEnvironmentMass(content, context);
    default:
      throw new Error(`No service computes a ${content.type} yet`);
  }
}
