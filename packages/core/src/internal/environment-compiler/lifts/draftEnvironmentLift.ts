import type {
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentLiftStop,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentNeed } from "../IEnvironmentNeed";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import type { ILiftLevel } from "./ILiftLevel";
import type { ILiftPlan } from "./ILiftPlan";
import type { ILiftStop } from "./ILiftStop";
import { admitLiftStops } from "./admitLiftStops";
import { anchorLiftStop } from "./anchorLiftStop";
import { buildLiftLanding } from "./buildLiftLanding";
import { buildLiftShaft } from "./buildLiftShaft";
import { measureLiftStop } from "./measureLiftStop";
import { pieceLift } from "./pieceLift";
import { planLift } from "./planLift";
import { raiseLiftFrame } from "./raiseLiftFrame";
import { rankLiftStops } from "./rankLiftStops";
import { readLiftLevel } from "./readLiftLevel";
import { recordLift } from "./recordLift";

/**
 * Draft a lift: its car at rest, the doors and landing of every stop and the
 * walls around them.
 *
 * A stop with a stated height is computed here once. One that names an anchor has
 * its height from the place of that anchor, so it and the walls are steps.
 */
export function draftEnvironmentLift(
  content: IAutoMovieEnvironmentLift,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  admitLiftStops(content, report);
  const stated: ILiftStop[] = content.stops.flatMap(
    ({ id, at }): ILiftStop[] =>
      at.type === "local" ? [{ id, height: at.height }] : [],
  );
  const measured: IAutoMovieEnvironmentLiftStop[] = content.stops.filter(
    ({ at }): boolean => at.type === "anchor",
  );
  const rankable: boolean = !refused && measured.length === 0;
  const draft: IEnvironmentDraftContext = { model: context.model, report };
  const level: ILiftLevel | null = readLiftLevel(content, draft);
  const ranked: readonly ILiftStop[] | null =
    rankable && level !== null ? rankLiftStops(stated, level, report) : null;
  const read: ILiftPlan | null = planLift(content, level, draft);
  if (refused || read === null) return null;
  const plan: ILiftPlan = read;
  const built: ILiftBuilt | null =
    ranked === null ? null : build(ranked, report);
  if (refused) return null;
  const anchors: Map<string, IAutoMovieTransform> = new Map();
  for (const { id, height } of stated)
    for (const [name, frame] of anchorLiftStop(id, plan))
      anchors.set(name, raiseLiftFrame(height, frame));
  return { anchors, expand };

  function expand({
    entry,
    name,
    report: refuse,
  }: IEnvironmentScope): IEnvironmentStep[] {
    const origin: string = keyEnvironmentResult("anchor", entry);
    const heights: ReadonlyMap<string, string> = new Map(
      measured.map(({ id }): [string, string] => [
        id,
        keyEnvironmentResult("own", `${entry}/${id}`),
      ]),
    );
    const levels: IEnvironmentStep[] = measured.flatMap(
      ({ id, at }): IEnvironmentStep[] => {
        if (at.type !== "anchor") return [];
        const axis: string = `stops.${id}.at.anchor`;
        const target: string = keyEnvironmentResult("anchor", at.anchor);
        const level: string = heights.get(id)!;
        return [
          {
            id: level,
            needs: [
              { id: origin, path: axis },
              { id: target, path: axis },
            ],
            run: (results): number | undefined =>
              measureLiftStop(
                axis,
                plan,
                results(origin),
                results(target),
                refuse,
              ),
          },
          ...[...anchorLiftStop(id, plan)].map(
            ([anchor, frame]): IEnvironmentStep => ({
              id: keyEnvironmentResult("anchor", `${entry}/${anchor}`),
              needs: [
                { id: origin, path: axis },
                { id: level, path: axis },
              ],
              run: (results): IAutoMovieTransform =>
                compose(results(origin), raiseLiftFrame(results(level), frame)),
            }),
          ),
        ];
      },
    );
    return [
      ...levels,
      {
        id: keyEnvironmentResult("form", entry),
        needs: [
          { id: origin, path: "stops" },
          ...[...heights.values()].map(
            (id): IEnvironmentNeed => ({ id, path: "stops" }),
          ),
        ],
        run: (results): IEnvironmentForm | undefined => {
          const stops: readonly ILiftStop[] | null =
            ranked ??
            rankLiftStops(
              [
                ...stated,
                ...[...heights].map(
                  ([id, key]): ILiftStop => ({ id, height: results(key) }),
                ),
              ],
              plan,
              refuse,
            );
          if (stops === null) return undefined;
          const ready: ILiftBuilt | null = built ?? build(stops, refuse);
          if (ready === null) return undefined;
          return (
            recordLift(
              name,
              results(origin),
              plan,
              ready.stops,
              pieceLift(plan, ready.stops, ready.shaft, ready.slab),
              refuse,
            ) ?? undefined
          );
        },
      },
    ];
  }

  /** Build what stands around the stops, which run from the lowest up. */
  function build(
    stops: readonly ILiftStop[],
    refuse: (finding: IEnvironmentFinding) => void,
  ): ILiftBuilt | null {
    const { shaft, landing } = content;
    const walls: IAutoMovieModel | null =
      shaft === undefined
        ? null
        : buildLiftShaft(plan, plan.shaft!, shaft.finish, stops, refuse);
    return shaft !== undefined && walls === null
      ? null
      : {
          stops,
          shaft: walls,
          slab: landing === undefined ? null : buildLiftLanding(plan, landing),
        };
  }
}

/** A lift whose stops all have their heights. */
interface ILiftBuilt {
  /** The stops from the lowest up. */
  readonly stops: readonly ILiftStop[];

  /** The walls, or `null` inside a building. */
  readonly shaft: IAutoMovieModel | null;

  /** The landing of every stop, or `null` for a building's floors. */
  readonly slab: IAutoMovieModel | null;
}
