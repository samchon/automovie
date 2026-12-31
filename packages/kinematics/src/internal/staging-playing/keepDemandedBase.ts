import type { IAutoMovieStaging } from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { sameInput } from "../span-recalling/sameInput";
import type { IPlayedStaging } from "./IPlayedStaging";

/**
 * After admission and scheduling, keep a requested movement when only the
 * keyed values or omitted path points of independent bodies have changed.
 * Compare the resolved clock and the rigs too. A shared instant or a change
 * to a rig outside the picture can affect even a motion with a channel mask.
 */
export function keepDemandedBase(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  before: IPlayedStaging,
): IPlayedStaging.IPlayedBasis | undefined {
  const { demand, staging } = timed;
  const basis = before.reportBasis;
  if (!demand || !before.asked?.demand?.outputs || before.asked.continues ||
      before.asked.demand.report || before.asked.demand.horizon !== undefined ||
      before.asked.demand.point || before.legs?.length !== 1 || before.findings.length ||
      basis.type !== "played" || basis.loose.length || basis.measured.length ||
      timed.begin !== 0 || timed.cut !== null || timed.rigs || timed.requests.length ||
      staging.staging.clearance !== null || staging.cycles.length || staging.choices.length ||
      staging.leftOut?.length || staging.bodies.some(({ rig }) => rig.rig.loose?.length) ||
      !staging.statements.every(({ statement }) =>
        (statement.type === "instant" && statement.at?.type !== "event") ||
        statement.type === "base" || statement.type === "path"))
    return undefined;
  const prior = basis.timed;
  const old = prior.staging;
  if (!sameInput(prior.unreadWays, timed.unreadWays) ||
      !sameInput(prior.demand, demand) || !sameInput(prior.schedule, timed.schedule) ||
      !sameInput(old.bodies, staging.bodies) || !sameInput(prior.reads, timed.reads) ||
      !sameInput(old.moments, staging.moments) || !sameInput(old.durations, staging.durations) ||
      !sameInput(old.leftOut, staging.leftOut) ||
      old.statements.length !== staging.statements.length) return undefined;

  const needed = new Set(demand.unknowns.flatMap(({ unknown }) =>
    unknown.root || unknown.coordinates.length ? [staging.bodies[unknown.body]!.id] : []));
  // A root in another frame may bring in an otherwise unread track when
  // laying bases. Preserve every such frame owner's inputs.
  for (const { frames } of staging.statements)
    for (const frame of frames) {
      if (frame.type === "derived") return undefined;
      if (frame.body >= 0) needed.add(staging.bodies[frame.body]!.id);
    }
  // Both clocks independently proved that the omitted geometry has no
  // reader. Mask only the points of a single top-level occurrence.
  const paths = new Set<number>();
  for (const index of timed.unreadWays ?? []) {
    const one = staging.statements[index]!;
    const { path } = one.address;
    if (path.length !== 1 || one.address.passes.length ||
      path[0] !== staging.staging.statements[index]?.id ||
      path[0] !== old.staging.statements[index]?.id ||
      one.statement.type !== "path" || old.statements[index]!.statement.type !== "path" ||
      old.staging.statements[index]?.type !== "path" ||
      staging.staging.statements[index]?.type !== "path") return undefined;
    paths.add(index);
  }
  // Ignore only finite channel values and root positions on skipped bodies.
  // Key times, rates, names, rotations and declaration order must still match.
  const project = ({ statements, ...rest }: IAutoMovieStaging) => ({
    ...rest,
    statements: statements.map((one, index) => {
      if (paths.has(index) && one.type === "path" && one.course.type === "points")
        return {
          ...one,
          course: {
            ...one.course,
            points: one.course.points.map((point) => ({ ...point, place: null })),
          },
        };
      if (one.type !== "base" || needed.has(one.body)) return one;
      // Every clock, pace and orientation still participates in the comparison.
      // Only an admitted, finite position on a body without readers is omitted.
      return {
        ...one,
        ...(one.root && {
          root: {
            ...one.root,
            keys: one.root.keys.map((key) => {
              const { position } = key.place;
              return [position.x, position.y, position.z].every((part) => Math.abs(part) < Infinity)
                ? { ...key, place: { ...key.place, position: { x: 0, y: 0, z: 0 } } }
                : key;
            }),
          },
        }),
        keys: one.keys.map((key) => ({
          ...key,
          // A drawn or bounded value is no plain number and stays in the comparison.
          values: key.values.map((value) =>
            typeof value.value === "number" && Math.abs(value.value) < Infinity ? { ...value, value: 0 } : value),
        })),
      };
    }),
  });
  if (!sameInput(project(old.staging), project(staging.staging))) return undefined;
  for (const [index, one] of staging.statements.entries()) {
    const { statement } = one;
    const previous = old.statements[index]!;
    if (paths.has(index) || (statement.type === "base" && !needed.has(statement.body))) {
      if (!sameInput({ ...previous, statement }, one)) return undefined;
    } else if (!sameInput(previous, one)) return undefined;
  }
  return basis;
}
               
