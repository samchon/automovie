import type {
  IAutoMovieFormationLayout,
  IAutoMovieFormationPlacement,
  IAutoMovieFormationReform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { prepareLerp } from "../keyframes/envelopes/prepareLerp";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import { localFormationPoint } from "./localFormationPoint";
import { prepareFormationPlacement } from "./prepareFormationPlacement";
import { prepareGroundedFormationPoint } from "./prepareGroundedFormationPoint";

export function prepareReformSlots(
  formation: IAutoMovieFormationPlacement,
  reforms: readonly Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[],
): AutoMovieGeometryPopulationFormation.IFormationSlots {
  const world = prepareGroundedFormationPoint(formation);
  const rest = prepareFormationPlacement(formation, world);
  if (reforms.length === 0 || (formation.blocks?.length ?? 0) > 0)
    return { rest, prepareMember: (_slot, point) => () => point };

  const layouts: IAutoMovieFormationLayout[] = [];
  function index(layout: IAutoMovieFormationLayout): number {
    const at = layouts.indexOf(layout);
    return at === -1 ? layouts.push(layout) - 1 : at;
  }
  const pairs = reforms.map(({ fromLayout, layout }) => ({
    from: index(fromLayout ?? formation.layout),
    to: index(layout),
  }));
  const dressed = layouts.flatMap((layout) =>
    layout.kind === "scatter" || layout.dressing === undefined
      ? []
      : [layout.dressing],
  );
  const lateral = dressed.some((item) => item.lateral !== 0);
  const depth = dressed.some((item) => item.depth !== 0);

  return {
    rest,
    prepareMember: (slot, resting) => {
      const dressing: IFormationDressingRatios = {
        lateral: lateral
          ? seededValue(formation.seed, slot, 0x64726573) * 2 - 1
          : 0,
        depth: depth
          ? seededValue(formation.seed, slot, 0x73646570) * 2 - 1
          : 0,
      };
      const points = layouts.map((layout) =>
        localFormationPoint(formation, slot, layout, dressing),
      );
      const readers = pairs.map(({ from, to }) => {
        const a = points[from]!;
        const b = points[to]!;
        const x = prepareLerp(a.x, b.x);
        const z = prepareLerp(a.z, b.z);
        const starting = world({ x: x(0), z: z(0) });
        const settled = world({ x: x(1), z: z(1) });
        return (progress: number): IAutoMovieVector3 =>
          progress === 0
            ? starting
            : progress === 1
              ? settled
              : world({ x: x(progress), z: z(progress) });
      });
      return (sample) =>
        sample === null ? resting : readers[sample.index]!(sample.progress);
    },
  };
}
