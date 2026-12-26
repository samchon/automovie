import {
  type AutoMovieGeometryFrameRuleOperations as Rule,
  AutoMovieGeometryRigRoomOperations as Room,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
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
import type { IMeasuringGround } from "../statement-measuring/IMeasuringGround";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { holdingRelations } from "../statement-measuring/holdingRelations";
import { sweepBodies } from "../statement-measuring/sweepBodies";
import { tellMeasured } from "../statement-measuring/tellMeasured";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { ITieGround } from "./ITieGround";

/**
 * Instantiate the timestamp-dependent ground of a once-prepared tie at one second,
 * keeping tracks, held poses and active holding relations fresh without rebuilding
 * invariant tie topology or sweep plans.
 */
export function groundTieAt(
  prepared: ITieGround,
  props: {
    readonly staging: IAutoMovieResolvedStaging;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    readonly seconds: Float64Array;
    readonly kept: readonly AutoMovieKinematicsStatementMeasuring.IKept[];
    readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];
    readonly tied: AutoMovieKinematicsStatementMeasuring.ITied | null;
    readonly reading?: { readonly around: Float64Array | null };
  },
): {
  readonly ground: IMeasuringGround;
  readonly ask: Extract<StatementAsk, { readonly type: "tie" }> | null;
  readonly findings: StagedFinding[];
} {
  const { staging, second, side, seconds, kept: keptPoses, tracks, tied, reading } = props;
  const findings: StagedFinding[] = [...prepared.findings];

  let ask: Extract<StatementAsk, { readonly type: "tie" }> | null = null;
  if (prepared.valid) {
    if (reading !== undefined) {
      ask = {
        type: "tie",
        tie: prepared.tie,
        holds: prepared.holds,
        law: null,
        around: reading.around,
      };
    } else if (tied === null && prepared.tie.changes) {
      findings.push(
        tellMeasured(
          prepared.statement,
          "missing",
          "What the tie remembers at this second",
          "The tie binds for a while, from the place that it finds or one way, and what it remembers of the movement before is not given, so the pose does not keep it.",
          "Follow the movement since the begin of the coupling, and hand on what the tie remembers.",
        ),
      );
    } else {
      const law = tied === null
        ? prepared.tie.rig.couplings[0]!
        : tied.state.engaged
          ? Room.engageTies(prepared.tie.rig, [tied.state]).couplings[0]!
          : null;
      ask = {
        type: "tie",
        tie: prepared.tie,
        holds: prepared.holds,
        law: law as Extract<StatementAsk, { readonly type: "tie" }>["law"],
        around: tied?.values ?? null,
      };
    }
  }

  const asks: Map<number, readonly StatementAsk[]> = new Map([
    [prepared.statement, ask === null ? EMPTY_ASKS : [ask]],
  ]);
  if (ask === null) {
    const placing: IMeasuringGround["placing"] = {
      bodies: staging.bodies,
      relations: EMPTY_RELATIONS,
      loose: EMPTY_LOOSE,
      bases: null,
      kept: EMPTY_KEPT_FRAMES,
      tolerance: staging.staging.tolerance.distance,
    };
    return {
      ground: {
        staging,
        second,
        side,
        seconds,
        asks,
        placing,
        kept: EMPTY_KEPT_SCENES,
        solids: null,
        findings,
        masses: EMPTY_MASSES,
        sweepPlan: { asks, bodies: EMPTY_SWEEP_BODIES },
      },
      ask: null,
      findings,
    };
  }

  const { frames, held, hasMassFrames } = prepared;
  const stays: AutoMovieKinematicsFrameReading.IKept[] =
    tracks.length === 0 || frames.length === 0
      ? []
      : [...readTracks(tracks, frames, second, side)];
  const whole: Pick<IFrameScene, "bodies" | "relations"> = {
    bodies: staging.bodies,
    relations:
      frames.length === 0
        ? EMPTY_RELATIONS
        : holdingRelations(staging, seconds, second, side),
  };

  let precomputedMasses: ReadonlyMap<number, readonly IAutoMovieRigMass[]> = EMPTY_MASSES;
  let sweepBodiesPlan: readonly (IMeasuringGround.ISweepBody | undefined)[];
  if (!hasMassFrames) {
    sweepBodiesPlan = prepared.staticSweepPlan!;
  } else {
    const massBodies: Set<number> = new Set();
    const collectMassBodies = (
      list: readonly IAutoMovieResolvedFrame[],
      relations: IFrameScene["relations"],
    ): void => {
      for (let i: number = 0; i < list.length; ++i) {
        const frame = list[i]!;
        if (frame.type !== "derived") continue;
        if (frame.rule.type === "mass")
          for (const body of massGroup(relations, frame.bodies))
            massBodies.add(body);
        collectMassBodies(frame.of, relations);
      }
    };
    collectMassBodies(frames, whole.relations);
    const heldInner: readonly IAutoMovieResolvedFrame[] =
      held.length === 0 ? EMPTY_FRAMES : held.flatMap(({ of }) => of);
    for (let i: number = 0; i < keptPoses.length; ++i) {
      const thenRelations = holdingRelations(
        staging,
        seconds,
        seconds[keptPoses[i]!.moment]!,
        side,
      );
      collectMassBodies(frames, thenRelations);
      if (heldInner.length > 0) collectMassBodies(heldInner, thenRelations);
    }
    const massesMap: Map<number, readonly IAutoMovieRigMass[]> = new Map();
    for (const body of massBodies) {
      let cached = prepared.massesCache.get(body);
      if (cached === undefined) {
        const weighed = weighLinks(staging.bodies[body]!.rig);
        cached = { masses: weighed.masses, findings: weighed.findings };
        prepared.massesCache.set(body, cached);
      }
      massesMap.set(body, cached.masses);
      if (cached.findings.length > 0) findings.push(...cached.findings);
    }
    precomputedMasses = massesMap;

    const sweepMasses: Set<number> = new Set();
    const visitMassFrame = (frame: IAutoMovieResolvedFrame): void => {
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
        visitMassFrame(frame.of[i]!);
    };
    for (let i: number = 0; i < frames.length; ++i) visitMassFrame(frames[i]!);

    const plan: (IMeasuringGround.ISweepBody | undefined)[] = new Array(
      staging.bodies.length,
    );
    for (let body: number = 0; body < staging.bodies.length; ++body) {
      const own: ReadonlySet<number> | undefined =
        prepared.staticSweepRead.get(body);
      const wantsMass: boolean = sweepMasses.has(body);
      if ((own === undefined || own.size === 0) && !wantsMass) continue;
      plan[body] = {
        asked:
          own === undefined
            ? new Int32Array(0)
            : Int32Array.from(own).sort((a: number, b: number): number => a - b),
        wantsMass,
      };
    }
    sweepBodiesPlan = plan;
  }

  const placing: IMeasuringGround["placing"] = {
    ...whole,
    loose: EMPTY_LOOSE,
    bases: null,
    kept: stays,
    tolerance: staging.staging.tolerance.distance,
  };

  let keptMap: ReadonlyMap<number, IMeasuringScene> = EMPTY_KEPT_SCENES;
  if (keptPoses.length > 0) {
    const mutableKept: Map<number, IMeasuringScene> = new Map();
    const scenes: AutoMovieKinematicsFrameReading.IKept[][] = [stays];
    const asked: readonly IAutoMovieResolvedFrame[] =
      held.length === 0 ? frames : [...frames, ...held.flatMap(({ of }) => of)];
    for (let i: number = 0; i < keptPoses.length; ++i) {
      const { moment, pose } = keptPoses[i]!;
      const then: Pick<IFrameScene, "bodies" | "relations"> = {
        bodies: staging.bodies,
        relations: holdingRelations(staging, seconds, seconds[moment]!, side),
      };
      const { links, moves } = sweepBodies(
        then,
        pose,
        asked,
        null,
        false,
        null,
        precomputedMasses,
      );
      const own: AutoMovieKinematicsFrameReading.IKept[] =
        tracks.length === 0
          ? []
          : [...readTracks(tracks, asked, seconds[moment]!, side)];
      scenes.push(own);
      mutableKept.set(moment, {
        pose,
        placing: { ...placing, ...then, links, kept: own },
        moves,
        columns: [],
        width: 0,
        kept: mutableKept,
        solids: null,
      });
    }
    for (let i: number = 0; i < held.length; ++i) {
      const frame = held[i]!;
      const there: IMeasuringScene | undefined = mutableKept.get(frame.moment);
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
        for (let s: number = 0; s < scenes.length; ++s)
          scenes[s]!.push({ frame, at: placed.at });
    }
    keptMap = mutableKept;
  }

  return {
    ground: {
      staging,
      second,
      side,
      seconds,
      asks,
      placing,
      kept: keptMap,
      solids: null,
      findings,
      masses: precomputedMasses,
      sweepPlan: { asks, bodies: sweepBodiesPlan },
    },
    ask,
    findings,
  };
}

const EMPTY_ASKS: readonly StatementAsk[] = [];
const EMPTY_FRAMES: readonly IAutoMovieResolvedFrame[] = [];
const EMPTY_RELATIONS: IFrameScene["relations"] = [];
const EMPTY_LOOSE: IFrameScene["loose"] = [];
const EMPTY_KEPT_FRAMES: readonly AutoMovieKinematicsFrameReading.IKept[] = [];
const EMPTY_KEPT_SCENES: ReadonlyMap<number, IMeasuringScene> = new Map();
const EMPTY_MASSES: ReadonlyMap<number, readonly IAutoMovieRigMass[]> = new Map();
const EMPTY_SWEEP_BODIES: readonly (IMeasuringGround.ISweepBody | undefined)[] = [];
