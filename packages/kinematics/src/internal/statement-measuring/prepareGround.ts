import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { holdLines } from "../frame-reading/holdLines";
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
import { prepareSolidOwners } from "./bodyOfSolid";
import { framesOfAsk } from "./framesOfAsk";
import { prepareRelations } from "./holdingRelations";
import { innerFrames } from "./innerFrames";
import { prepareSolidReader } from "./prepareSolidReader";
import { prepareSweepPlan } from "./prepareSweepPlan";
import { statementPairs } from "./statementPairs";
import { sweepBodies } from "./sweepBodies";
import { tellMeasured } from "./tellMeasured";

/** Owned by one immutable play or statement sweep. */
export interface IGroundReuse {
  staging: AutoMovieKinematicsStatementMeasuring.IProps["staging"] | undefined;
  questions?: askStatement.IPlans;
  relations?: ReturnType<typeof prepareRelations>;
  clearance?: IMeasuringGround["clearance"];
  measuredPairs?: {
    readonly selection: IMeasuringScene.ISelection;
    readonly bodies: NonNullable<IMeasuringGround["sweepPlan"]>["bodies"];
  };
  sweeps?: Map<IAutoMovieResolvedPose, {
    readonly frames: readonly IAutoMovieResolvedFrame[];
    readonly swept: ReturnType<typeof sweepBodies>;
  }>;
  projectedFrames: readonly IAutoMovieResolvedFrameDerived[] | undefined;
  bodiesWithLines: IFrameScene["bodies"] | undefined;
  massesByBody: Map<number, ReturnType<typeof weighLinks>>;
  keptCache: {
    readonly propsKept: AutoMovieKinematicsStatementMeasuring.IProps["kept"];
    readonly frames: readonly IAutoMovieResolvedFrame[];
    readonly needed: KeptFrames | null;
    readonly kept: Map<number, IMeasuringScene>;
    readonly heldStays: readonly AutoMovieKinematicsFrameReading.IKept[];
    readonly heldFindings: readonly StagedFinding[];
    readonly sweepBodies: readonly (IMeasuringGround.ISweepBody | undefined)[];
  } | undefined;
}

export function createGroundReuse(): IGroundReuse {
  return {
    staging: undefined,
    projectedFrames: undefined,
    bodiesWithLines: undefined,
    massesByBody: new Map(),
    keptCache: undefined,
  };
}

function sameFrameList(
  a: readonly IAutoMovieResolvedFrame[],
  b: readonly IAutoMovieResolvedFrame[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

type KeptFrames = Map<number, IAutoMovieResolvedFrame[]>;

function sameKeptFrames(
  a: KeptFrames | null,
  b: KeptFrames | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null || a.size !== b.size) return false;
  for (const [moment, frames] of a) {
    const other = b.get(moment);
    if (!other || !sameFrameList(frames, other)) return false;
  }
  return true;
}

/** A held child belongs to its own moment. A delayed child has its own track. */
function localMasses(
  frames: readonly IAutoMovieResolvedFrame[],
): readonly IAutoMovieResolvedFrameDerived[] {
  const found: IAutoMovieResolvedFrameDerived[] = [];
  const visit = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type !== "derived" || frame.rule.type === "held" || frame.rule.type === "delayed")
      return;
    for (const child of frame.of) visit(child);
    if (frame.rule.type === "mass") found.push(frame);
  };
  for (const frame of frames) visit(frame);
  return found;
}

/**
 * Work out once what some statements ask at a second and where everything stands that does
 * not depend on the pose which is searched: other moments, other movements and the bases.
 *
 * A frame of another movement is read at each second by itself, because it moves on between them.
 * A frame that stays where it was is placed in the pose of its moment. The inner ones come
 * first, because an outer one may be made of them. What cannot be read is left out and told.
 *
 * @param purpose A solve can still add mass and speed constraints. A measurement already
 * has all its requests, including which earlier poses it reads.
 */
export function prepareGround(
  props: Omit<AutoMovieKinematicsStatementMeasuring.IProps, "statement" | "pose" | "unknowns">,
  statements: Iterable<number>,
  purpose: "solve" | "measure" = "solve",
  reuse?: IGroundReuse,
): IMeasuringGround {
  const { staging, second, side, seconds, tracks = [] } = props;
  if (reuse !== undefined && reuse.staging !== staging) {
    reuse.staging = staging;
    reuse.questions = undefined;
    reuse.clearance = undefined;
    reuse.measuredPairs = undefined;
    reuse.sweeps = undefined;
    reuse.projectedFrames = undefined;
    reuse.bodiesWithLines = undefined;
    reuse.massesByBody.clear();
    reuse.keptCache = undefined;
  }
  if (reuse && reuse.questions?.seconds !== seconds) {
    reuse.questions = { seconds, keys: new Map(), holds: new Map(), measures: new Map(), rates: new Map() };
    reuse.relations = undefined;
    reuse.keptCache = undefined;
  }
  const asks: Map<number, readonly StatementAsk[]> = new Map();
  const findings: StagedFinding[] = [];
  let relations = reuse?.relations;
  let missingLeads: Set<number> | undefined;
  const missingLead = (statement: number): void => {
    if (missingLeads?.has(statement)) return;
    (missingLeads ??= new Set()).add(statement);
    findings.push(tellMeasured(
      statement, "missing", "A lead key whose moment occurs",
      "No lead key has a second. The relation keeps the first declared share.",
      "Give the share as a number or name a moment that occurs.",
    ));
  };
  const holding = (at: number): IFrameScene["relations"] => {
    if (!relations) {
      relations = prepareRelations(staging, seconds);
      if (reuse) reuse.relations = relations;
    }
    return relations(at, side, missingLead);
  };
  // A solve may add shared clearance constraints later. A measured statement
  // reads solids only when one of its own requests names them.
  let needsSolids = purpose === "solve";
  for (const number of statements) {
    const list = askStatement(props, number, findings, purpose, reuse?.questions);
    asks.set(number, list);
    if (!needsSolids && list.some((ask) => ask.type === "solids"))
      needsSolids = true;
  }
  const solids = needsSolids ? props.solids : null;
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

  const stays: AutoMovieKinematicsFrameReading.IKept[] = tracks.length === 0
    ? []
    : [...readTracks(tracks, frames, second, side)];
  const masses = innerFrames(frames, "mass");
  const projected = innerFrames(frames, "projected");
  const needed: KeptFrames | null = purpose === "measure" && props.kept.length > 0
    ? new Map()
    : null;
  if (needed !== null) {
    const requireFrames = (moment: number, requested: readonly IAutoMovieResolvedFrame[]): void => {
      let group = needed.get(moment);
      if (!group) needed.set(moment, group = []);
      for (const frame of requested) if (!group.includes(frame)) group.push(frame);
    };
    for (const frame of held) requireFrames(frame.moment, frame.of);
    const collect = (ask: StatementAsk): void => {
      if (ask.type === "tie") {
        for (const hold of ask.holds) collect(hold.ask);
        return;
      }
      if (ask.type !== "hold") return;
      const at = [ask.a, ask.b];
      const from = ask.surfaces?.from ?? -1;
      if (from >= 0) requireFrames(from, at);
      for (const [axis, direction] of ask.directions.entries())
        if (direction?.type === "kept" &&
          !((axis === 0 || axis === 2) && ask.surfaces?.rolls))
          requireFrames(direction.moment, at);
    };
    for (const list of asks.values()) for (const ask of list) collect(ask);
  }
  const moments = needed?.size === 0 ? [] : props.kept;
  let bodiesWithLines: IFrameScene["bodies"];
  if (
    reuse !== undefined &&
    reuse.projectedFrames !== undefined &&
    reuse.bodiesWithLines !== undefined &&
    sameFrameList(projected, reuse.projectedFrames)
  ) {
    bodiesWithLines = reuse.bodiesWithLines;
  } else {
    bodiesWithLines = holdLines(staging.bodies, projected);
    if (reuse !== undefined) {
      reuse.projectedFrames = projected;
      reuse.bodiesWithLines = bodiesWithLines;
    }
  }
  const currentMasses = purpose === "measure" && masses.length > 0
    ? localMasses(frames)
    : masses;
  const whole: Pick<IFrameScene, "bodies" | "relations"> = {
    // The solids under a laid frame are prepared once for every pose that is tried.
    bodies: bodiesWithLines,
    relations: purpose === "solve" || currentMasses.length > 0
      ? holding(second)
      : [],
  };
  const precomputedMasses: Map<number, readonly IAutoMovieRigMass[]> = new Map();
  const relationsAt: Map<number, IFrameScene["relations"]> = new Map();
  if (masses.length > 0) {
    // Keep the order of mass findings, including bodies carried only at a kept moment.
    const demanded = new Map<number, Set<IAutoMovieResolvedFrameDerived>>();
    if (currentMasses.length) {
      relationsAt.set(second, whole.relations);
      demanded.set(second, new Set(currentMasses));
    }
    for (const { moment } of moments) {
      if (needed && !needed.has(moment)) continue;
      const required = needed ? localMasses(needed.get(moment)!) : masses;
      if (required.length === 0) continue;
      const at: number = seconds[moment]!;
      let group = demanded.get(at);
      if (!group) {
        demanded.set(at, group = new Set());
        relationsAt.set(at, holding(at));
      }
      for (const frame of required) group.add(frame);
    }
    for (const [at, relations] of relationsAt)
      for (const frame of demanded.get(at)!)
        for (const body of massGroup(relations, frame.bodies)) {
          if (precomputedMasses.has(body)) continue;
          let weighed = reuse?.massesByBody.get(body);
          if (weighed === undefined) {
            weighed = weighLinks(staging.bodies[body]!.rig);
            reuse?.massesByBody.set(body, weighed);
          }
          precomputedMasses.set(body, weighed.masses);
          findings.push(...weighed.findings);
        }
  }
  const bases: IFrameScene["bases"] = props.bases !== null && based.length > 0
    ? sweepBodies(whole, props.bases, based.flatMap(({ of }) => of), null, true, null, precomputedMasses).links
    : null;

  const canCacheKept: boolean =
    reuse !== undefined &&
    purpose === "measure" &&
    tracks.length === 0 &&
    masses.length === 0 &&
    based.length === 0 &&
    solids === null;

  if (
    canCacheKept &&
    reuse!.keptCache !== undefined &&
    reuse!.keptCache.propsKept === props.kept &&
    sameFrameList(frames, reuse!.keptCache.frames) &&
    sameKeptFrames(needed, reuse!.keptCache.needed)
  ) {
    const cached = reuse!.keptCache;
    if (cached.heldFindings.length > 0) findings.push(...cached.heldFindings);
    const placing: IMeasuringGround["placing"] = {
      ...whole,
      loose: [],
      bases: null,
      kept: cached.heldStays,
      tolerance: staging.staging.tolerance.distance,
    };
    return {
      staging,
      second,
      side,
      seconds,
      asks,
      placing,
      kept: cached.kept,
      solids: null,
      findings,
      masses: precomputedMasses,
      sweepPlan: { asks, bodies: cached.sweepBodies },
    };
  }

  const placing: IMeasuringGround["placing"] = {
    ...whole,
    loose: [],
    bases,
    kept: stays,
    tolerance: staging.staging.tolerance.distance,
  };

  const kept: Map<number, IMeasuringScene> = new Map();
  const scenes: AutoMovieKinematicsFrameReading.IKept[][] = [stays];
  const full: readonly IAutoMovieResolvedFrame[] = needed || held.length === 0
    ? frames
    : [...frames, ...held.flatMap(({ of }) => of)];
  // Only the link sweep is invariant. Rebuild track, base and held placements
  // for the current side. A common mass can change with its carriers.
  const prior = reuse?.sweeps;
  const sweeps: IGroundReuse["sweeps"] = reuse && purpose === "solve" && masses.length === 0 && moments.length
    ? new Map()
    : undefined;
  if (reuse && purpose === "solve") reuse.sweeps = sweeps;
  for (const { moment, pose } of moments) {
    const asked = needed ? needed.get(moment) : full;
    if (!asked) continue;
    const then: Pick<IFrameScene, "bodies" | "relations"> = {
      bodies: bodiesWithLines,
      relations: relationsAt.get(seconds[moment]!) ?? [],
    };
    let previous = sweeps ? sweeps.get(pose) ?? prior?.get(pose) : undefined;
    if (!previous || !sameFrameList(asked, previous.frames)) {
      previous = {
        frames: asked,
        swept: sweepBodies(then, pose, asked, null, false, null, precomputedMasses),
      };
    }
    sweeps?.set(pose, previous);
    const { links, moves } = previous.swept;
    const own: AutoMovieKinematicsFrameReading.IKept[] = tracks.length === 0
      ? []
      : [...readTracks(tracks, asked, seconds[moment]!, side)];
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
  const heldFindingsStart: number = findings.length;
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
  if (purpose === "solve") for (const [number, list] of asks) {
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
  let clearance: IMeasuringGround["clearance"];
  if (solids && purpose === "solve") {
    const last = reuse?.clearance;
    if (last && last.solids.bodies === solids.bodies && last.solids.first === solids.first &&
      last.solids.pairs === solids.pairs) {
      clearance = last.solids === solids ? last : { ...last, solids };
    } else {
      let reader: ReturnType<typeof prepareSolidReader> | undefined;
      clearance = {
        solids,
        owner: prepareSolidOwners(solids),
        reader: () => reader ??= prepareSolidReader(solids),
      };
    }
    if (reuse) reuse.clearance = clearance;
  }
  const ground: IMeasuringGround = {
    staging,
    second,
    side,
    seconds,
    asks,
    placing,
    kept,
    solids,
    ...(clearance && { clearance }),
    findings,
    masses: precomputedMasses,
    ...(upperOnlySolids.size === 0 ? {} : { upperOnlySolids }),
  };
  // One public measurement asks only for this statement's pairs. A solve
  // can add shared margins later and retains its complete clearance plan.
  if (purpose === "measure" && solids && asks.size === 1 && frames.length === 0) {
    const statement = asks.keys().next().value!;
    const last = reuse?.measuredPairs;
    if (last && last.selection.solids === solids && last.selection.statement === statement)
      return { ...ground, selection: last.selection, sweepPlan: { asks, bodies: last.bodies } };
    const numbers = statementPairs(solids, statement);
    // Missing poses can change between samples even with the same pair list.
    // Keep only the latest ordered subset. Distances always use the new poses.
    let lastValid: readonly number[] | undefined;
    let reader: ReturnType<typeof prepareSolidReader> | undefined;
    const selection: IMeasuringScene.ISelection = {
      statement, solids, numbers,
      ...(numbers.length > 0 && { owner: prepareSolidOwners(solids) }),
      ...(reuse && numbers.length > 0 && {
        reader: (valid: readonly number[]) => {
          if (reader && lastValid?.length === valid.length &&
            valid.every((pair, i) => pair === lastValid![i])) return reader;
          const prepared = prepareSolidReader(solids, valid, true);
          lastValid = valid;
          reader = prepared;
          return reader;
        },
      }),
    };
    const sweepPlan = numbers.length === 0
      ? { asks, bodies: [] }
      : prepareSweepPlan({ ...ground, selection }, asks);
    if (reuse) reuse.measuredPairs = { selection, bodies: sweepPlan.bodies };
    return { ...ground, selection, sweepPlan };
  }
  if (canCacheKept) {
    const plan = prepareSweepPlan(ground, asks);
    reuse!.keptCache = {
      propsKept: props.kept,
      frames,
      needed,
      kept,
      heldStays: stays,
      heldFindings: findings.length > heldFindingsStart
        ? findings.slice(heldFindingsStart)
        : [],
      sweepBodies: plan.bodies,
    };
    return { ...ground, sweepPlan: plan };
  }
  return ground;
}
