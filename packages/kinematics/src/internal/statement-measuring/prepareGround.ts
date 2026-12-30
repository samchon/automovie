import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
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
import { framesOfAsk } from "./framesOfAsk";
import { holdingRelations } from "./holdingRelations";
import { innerFrames } from "./innerFrames";
import { prepareSolidReader } from "./prepareSolidReader";
import { sweepBodies } from "./sweepBodies";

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
): IMeasuringGround {
  const { staging, second, side, seconds, solids, tracks = [] } = props;
  const asks: Map<number, readonly StatementAsk[]> = new Map();
  const findings: StagedFinding[] = [];
  for (const number of statements)
    asks.set(number, askStatement(props, number, findings, purpose));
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
  const whole: Pick<IFrameScene, "bodies" | "relations"> = {
    // The solids under a laid frame are prepared once for every pose that is tried.
    bodies: holdLines(staging.bodies, innerFrames(frames, "projected")),
    relations: purpose === "solve" || masses.length > 0
      ? holdingRelations(staging, seconds, second, side)
      : [],
  };
  const precomputedMasses: Map<number, readonly IAutoMovieRigMass[]> = new Map();
  const relationsAt: Map<number, IFrameScene["relations"]> = new Map();
  if (masses.length > 0) {
    // Keep the order of mass findings, including bodies carried only at a kept moment.
    relationsAt.set(second, whole.relations);
    for (const { moment } of props.kept) {
      const at: number = seconds[moment]!;
      if (!relationsAt.has(at))
        relationsAt.set(at, holdingRelations(staging, seconds, at, side));
    }
    for (const relations of relationsAt.values())
      for (const frame of masses)
        for (const body of massGroup(relations, frame.bodies)) {
          if (precomputedMasses.has(body)) continue;
          const weighed = weighLinks(staging.bodies[body]!.rig);
          precomputedMasses.set(body, weighed.masses);
          findings.push(...weighed.findings);
        }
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
  const needed: Set<number> | null = purpose === "measure" && props.kept.length > 0
    ? new Set(held.map(({ moment }) => moment))
    : null;
  if (needed !== null)
    for (const list of asks.values())
      for (const ask of list) {
        if (ask.type !== "hold") continue;
        const from: number = ask.surfaces?.from ?? -1;
        if (from >= 0) needed.add(from);
        for (const direction of ask.directions)
          if (direction?.type === "kept") needed.add(direction.moment);
      }
  const asked: readonly IAutoMovieResolvedFrame[] = held.length === 0
    ? frames
    : [...frames, ...held.flatMap(({ of }) => of)];
  for (const { moment, pose } of props.kept) {
    if (needed !== null && !needed.has(moment)) continue;
    const then: Pick<IFrameScene, "bodies" | "relations"> = {
      bodies: staging.bodies,
      relations: relationsAt.get(seconds[moment]!) ?? [],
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
  let reader: ReturnType<typeof prepareSolidReader> | undefined;
  return {
    staging,
    second,
    side,
    seconds,
    asks,
    placing,
    kept,
    solids,
    ...(solids && purpose === "solve"
      ? { clearance: { solids, reader: () => {
        reader ??= prepareSolidReader(solids);
        return reader;
      } } }
      : {}),
    findings,
    masses: precomputedMasses,
    ...(upperOnlySolids.size === 0 ? {} : { upperOnlySolids }),
  };
}
