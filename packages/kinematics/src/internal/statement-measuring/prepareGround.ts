import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { massGroup } from "../frame-reading/massGroup";
import { placeFrame } from "../frame-reading/placeFrame";
import { readTracks } from "../frame-reading/readTracks";
import { sameContent } from "../frame-reading/sameContent";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { askStatement } from "./askStatement";
import { framesOfAsk } from "./framesOfAsk";
import { holdingRelations } from "./holdingRelations";
import { innerFrames } from "./innerFrames";
import { sweepBodies } from "./sweepBodies";

/**
 * Work out once what some statements ask at a second and where everything stands that does
 * not depend on the pose which is searched: other moments, other movements and the bases.
 *
 * A frame of another movement is read at each second by itself, because it moves on between them.
 * A frame that stays where it was is placed in the pose of its moment. The inner ones come
 * first, because an outer one may be made of them. What cannot be read is left out and told.
 */
export function prepareGround(
  props: Omit<AutoMovieKinematicsStatementMeasuring.IProps, "statement" | "pose" | "unknowns">,
  statements: Iterable<number>,
): IMeasuringGround {
  const { staging, second, side, seconds, solids, tracks = [] } = props;
  const asks: Map<number, readonly StatementAsk[]> = new Map();
  const findings: StagedFinding[] = [];
  for (const number of statements)
    asks.set(number, askStatement(props, number, findings));
  const frames: readonly IAutoMovieResolvedFrame[] = [...asks.values()].flat().flatMap(
    framesOfAsk,
  );
  const held: readonly IAutoMovieResolvedFrameDerived[] = innerFrames(
    frames,
    "held",
  );
  const based: readonly IAutoMovieResolvedFrameDerived[] = innerFrames(
    frames,
    "base",
  );

  const stays: AutoMovieKinematicsFrameReading.IKept[] = [
    ...readTracks(tracks, frames, second, side),
  ];
  const whole: Pick<IFrameScene, "bodies" | "relations"> = {
    bodies: staging.bodies,
    relations: holdingRelations(staging, seconds, second, side),
  };
  // Precompute an immutable link-mass table once for all bodies referenced by mass frames.
  const massBodies: Set<number> = new Set();
  const collectMassBodies = (
    list: readonly IAutoMovieResolvedFrame[],
    relations: IFrameScene["relations"],
  ): void => {
    for (const frame of list) {
      if (frame.type !== "derived") continue;
      if (frame.rule.type === "mass")
        for (const body of massGroup(relations, frame.bodies))
          massBodies.add(body);
      collectMassBodies(frame.of, relations);
    }
  };
  collectMassBodies(frames, whole.relations);
  for (const { moment } of props.kept) {
    const thenRelations = holdingRelations(staging, seconds, seconds[moment]!, side);
    collectMassBodies(frames, thenRelations);
    collectMassBodies(held.flatMap(({ of }) => of), thenRelations);
  }
  const precomputedMasses: Map<number, readonly IAutoMovieRigMass[]> = new Map();
  for (const body of massBodies) {
    const weighed = weighLinks(staging.bodies[body]!.rig);
    precomputedMasses.set(body, weighed.masses);
    findings.push(...weighed.findings);
  }
  const bases: IFrameScene["bases"] = props.bases !== null && based.length > 0
    ? sweepBodies(whole, props.bases, based.flatMap(({ of }) => of), null, true, null, precomputedMasses).links
    : null;
  const placing: IMeasuringGround["placing"] = {
    ...whole,
    loose: [],
    bases,
    kept: stays,
    tolerance: staging.staging.tolerance.distance,
  };

  const kept: Map<number, IMeasuringScene> = new Map();
  const scenes: AutoMovieKinematicsFrameReading.IKept[][] = [stays];
  for (const { moment, pose } of props.kept) {
    const then: Pick<IFrameScene, "bodies" | "relations"> = {
      bodies: staging.bodies,
      relations: holdingRelations(staging, seconds, seconds[moment]!, side),
    };
    const asked: readonly IAutoMovieResolvedFrame[] = [
      ...frames,
      ...held.flatMap(({ of }) => of),
    ];
    const { links, moves } = sweepBodies(then, pose, asked, null, false, null, precomputedMasses);
    const own: AutoMovieKinematicsFrameReading.IKept[] = [
      ...readTracks(tracks, asked, seconds[moment]!, side),
    ];
    scenes.push(own);
    kept.set(moment, {
      pose,
      placing: { ...placing, ...then, links, kept: own },
      moves,
      columns: [],
      width: 0,
      kept,
      solids: null,
    });
  }
  for (const frame of held) {
    const there: IMeasuringScene | undefined = kept.get(frame.moment);
    // A moment without a pose is told where the frame is read.
    if (
      there === undefined ||
      stays.some((one) => sameContent(one.frame, frame))
    )
      continue;
    const placed: Rule.IFramePlace | null = takeStaged(
      placeFrame(there.placing, frame.of[0]!),
      findings,
    );
    if (placed !== null)
      for (const scene of scenes) scene.push({ frame, at: placed.at });
  }
  const upperOnlySolids: Set<number> = new Set();
  for (const [number, list] of asks) {
    let hasSolids: boolean = false;
    let allUpperOnly: boolean = true;
    for (let i: number = 0; i < list.length; ++i) {
      const ask = list[i]!;
      if (ask.type !== "solids") continue;
      hasSolids = true;
      if (ask.asked === null || ask.asked.least > -Infinity) {
        allUpperOnly = false;
        break;
      }
    }
    if (hasSolids && allUpperOnly) upperOnlySolids.add(number);
  }
  const sweepRead: Map<number, Set<number>> = new Map();
  const sweepMasses: Set<number> = new Set();
  const addSweepLink = (body: number, link: number): void => {
    let own: Set<number> | undefined = sweepRead.get(body);
    if (own === undefined) {
      own = new Set();
      sweepRead.set(body, own);
    }
    own.add(link);
  };
  const visitSweepFrame = (frame: IAutoMovieResolvedFrame): void => {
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
      for (const body of massGroup(whole.relations, frame.bodies))
        sweepMasses.add(body);
    for (let i: number = 0; i < frame.of.length; ++i)
      visitSweepFrame(frame.of[i]!);
  };
  for (let i: number = 0; i < frames.length; ++i) visitSweepFrame(frames[i]!);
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
  return {
    staging,
    second,
    side,
    seconds,
    asks,
    placing,
    kept,
    solids,
    findings,
    masses: precomputedMasses,
    sweepPlan: { asks, bodies: sweepPlan },
    ...(upperOnlySolids.size === 0 ? {} : { upperOnlySolids }),
  };
}
