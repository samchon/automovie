import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { landingLinks } from "../frame-reading/landingLinks";
import { massGroup } from "../frame-reading/massGroup";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { StatementAsk } from "./StatementAsk";
import { framesOfAsk } from "./framesOfAsk";

/**
 * Collect the links and masses once after the pose problem has added its own
 * constraints to the stated ones. Other collections of asks need their own sweep.
 *
 * A stated common mass takes along what its bodies carry. One that the solve adds, under a
 * number below 0, names all of its bodies.
 */
export function prepareSweepPlan(
  { staging, placing, solids }: IMeasuringGround,
  asks: ReadonlyMap<number, readonly StatementAsk[]>,
): NonNullable<IMeasuringGround["sweepPlan"]> {
  const sweepRead: Map<number, Set<number>> = new Map();
  const sweepMasses: Set<number> = new Set();
  const addSweepLink = (body: number, link: number): void => {
    if (link < 0 || link >= staging.bodies[body]!.rig.links.length) return;
    let own: Set<number> | undefined = sweepRead.get(body);
    if (own === undefined) {
      own = new Set();
      sweepRead.set(body, own);
    }
    own.add(link);
  };
  const visitSweepFrame = (
    frame: IAutoMovieResolvedFrame,
    stated: boolean,
  ): void => {
    if (frame.type === "fixed" && frame.body >= 0)
      addSweepLink(frame.body, frame.link);
    if (
      frame.type !== "derived" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.rule.type === "base"
    )
      return;
    if (frame.rule.type === "mass")
      for (
        const body of
        stated ? massGroup(placing.relations, frame.bodies) : frame.bodies
      )
        sweepMasses.add(body);
    for (const [body, link] of landingLinks(frame, staging.bodies))
      addSweepLink(body, link);
    for (let i: number = 0; i < frame.of.length; ++i)
      visitSweepFrame(frame.of[i]!, stated);
  };
  for (const [number, group] of asks)
    for (const ask of group)
      for (const frame of framesOfAsk(ask)) visitSweepFrame(frame, number >= 0);
  if (solids !== null) {
    for (let body: number = 0; body < solids.first.length; ++body) {
      const first: number = solids.first[body]!;
      if (first < 0) continue;
      const limit: number = first + staging.bodies[body]!.rig.links.length;
      for (let i: number = 0; i < solids.pairs.length; ++i) {
        const { a, b } = solids.pairs[i]!.pair;
        if (a >= first && a < limit) addSweepLink(body, a - first);
        if (b >= first && b < limit) addSweepLink(body, b - first);
      }
    }
  }
  const sweepPlan: (IMeasuringGround.ISweepBody | undefined)[] = new Array(
    staging.bodies.length,
  );
  for (let body: number = 0; body < staging.bodies.length; ++body) {
    const own: ReadonlySet<number> | undefined = sweepRead.get(body);
    const wantsMass: boolean = sweepMasses.has(body);
    if ((own === undefined || own.size === 0) && !wantsMass) continue;
    sweepPlan[body] = {
      asked:
        own === undefined
          ? new Int32Array(0)
          : Int32Array.from(own).sort((a: number, b: number): number => a - b),
      wantsMass,
    };
  }
  return { asks, bodies: sweepPlan };
}
