import type { IAutoMovieEnvironmentEntry } from "@automovie/interface";

import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "./IEnvironmentDraftContext";
import { draftEnvironmentBuilding } from "./buildings/draftEnvironmentBuilding";
import { draftEnvironmentMass } from "./draftEnvironmentMass";
import { draftEnvironmentObject } from "./draftEnvironmentObject";
import { draftEnvironmentFurnishing } from "./furnishing/draftEnvironmentFurnishing";
import { draftEnvironmentLift } from "./lifts/draftEnvironmentLift";
import { draftEnvironmentPassage } from "./passages/draftEnvironmentPassage";
import { draftEnvironmentRide } from "./rides/draftEnvironmentRide";
import { draftEnvironmentTerrain } from "./terrain/draftEnvironmentTerrain";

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
    case "building":
      return draftEnvironmentBuilding(content, context);
    case "furnishing":
      return draftEnvironmentFurnishing(content, context);
    case "passage":
      return draftEnvironmentPassage(content, context);
    case "ride":
      return draftEnvironmentRide(content, context);
    case "terrain":
      return draftEnvironmentTerrain(content, context);
    case "lift":
      return draftEnvironmentLift(content, context);
    default: {
      const type: unknown = (content as { readonly type?: unknown }).type;
      context.report({
        kind: "parameter",
        axis: "type",
        value: type,
        reason: `"${String(type)}" is no environment content`,
        fix: 'state an "object", "mass", "building", "furnishing", "passage", "ride", "terrain" or "lift" content',
      });
      return null;
    }
  }
}
