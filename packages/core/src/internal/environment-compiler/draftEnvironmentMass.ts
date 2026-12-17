import type {
  IAutoMovieEnvironmentMass,
  IAutoMovieModel,
  IAutoMovieRegionRing,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "./IEnvironmentDraftContext";
import type { IEnvironmentForm } from "./IEnvironmentForm";
import type { IEnvironmentOutline } from "./IEnvironmentOutline";
import type { IEnvironmentScope } from "./IEnvironmentScope";
import type { IEnvironmentStep } from "./IEnvironmentStep";
import { admitEnvironmentFinish } from "./admitEnvironmentFinish";
import { admitEnvironmentNumber } from "./admitEnvironmentNumber";
import { buildEnvironmentSolid } from "./buildEnvironmentSolid";
import { keyEnvironmentResult } from "./keyEnvironmentResult";
import { layEnvironmentPlate } from "./layEnvironmentPlate";
import { planEnvironmentOutline } from "./planEnvironmentOutline";

/** Draft a closed block over its footprint. */
export function draftEnvironmentMass(
  content: IAutoMovieEnvironmentMass,
  { report }: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  const outline: IEnvironmentOutline | null = planEnvironmentOutline(
    content.outline,
    "outline",
    report,
  );
  const high: boolean = admitEnvironmentNumber(
    "height",
    content.height,
    { minimum: 0, maximum: null, unit: "m", open: "minimum" },
    report,
  );
  const painted: boolean = admitEnvironmentFinish(
    content.finish,
    "finish",
    report,
  );
  if (outline === null || !high || !painted) return null;
  const { region } = outline;
  const { start, count }: IAutoMovieRegionRing = region.rings[0]!;
  const model: IAutoMovieModel = buildEnvironmentSolid(
    "mass",
    "mass",
    content.finish,
    [layEnvironmentPlate("solid", region, 0, content.height)],
  );
  return {
    anchors: new Map(),
    footprint: { floor: 0, rings: [region.points.slice(start, start + count)] },
    expand: ({ entry, name }: IEnvironmentScope): IEnvironmentStep[] => {
      const origin: string = keyEnvironmentResult("anchor", entry);
      return [
        {
          id: keyEnvironmentResult("form", entry),
          needs: [{ id: origin, path: "outline" }],
          run: (read): IEnvironmentForm => ({
            placements: [
              { node: name, model, frame: read<IAutoMovieTransform>(origin) },
            ],
          }),
        },
      ];
    },
  };
}
