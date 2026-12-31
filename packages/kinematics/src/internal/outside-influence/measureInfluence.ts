import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsInfluenceMeasuring,
  type AutoMoviePhysicsInfluencePreparing,
} from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { tellAt } from "../finding-placing/tellAt";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { trackFrames } from "../frame-moving/trackFrames";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { massesOfLinks } from "../mass-leading/massesOfLinks";
import { reachOf } from "../mass-leading/reachOf";
import { linkFrame } from "../staging-reporting/linkFrame";
import { SIZE_WITHOUT_REACH } from "./SIZE_WITHOUT_REACH";
import { influencedBody } from "./influencedBody";
import { readLaws } from "./readLaws";
import { usedLinksOfLaws } from "./usedLinksOfLaws";

/**
 * Tell what the declared influences do to some bodies whose movement is finished.
 *
 * A body that no influence reaches costs nothing. A force may be wrong by the share of the weight
 * that moves the balance of the largest body by the tolerance of a place, because an error beside
 * the weight tips a body by that share of its height.
 *
 * What nobody can follow is left out and told, and everything else is measured.
 *
 * @param movement The finished movement, with what ran in it as far as that is known.
 * @param bodies The bodies for which it is asked.
 * @param rootsAt World roots that can also place forces over the same interval.
 * @param interval Seconds. A body counts as long as it exists in them.
 */
export function measureInfluence(
  timed: ITimed,
  { pieces, runs = [] }: Pick<IMovement, "pieces"> & Partial<Pick<IMovement, "runs">>,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
  rootsAt?: Map<number, IRootCurves["place"]>,
): IAutoMovieStagingResult<IMeasured, IMeasured> {
  const { staging, schedule: { seconds } } = timed;
  const { gravity, tolerance: { distance } } = staging.staging;
  const findings: IPasses.IFinding[] = [];
  const tell = (finding: IPasses.IFinding): void => {
    findings.push(finding);
  };
  const heard: ITimed = { ...timed, passes: { ...timed.passes, tell } };
  const living: readonly number[] = bodies.filter(
    (body) => lifeOfFrames(staging, seconds, [linkFrame(body, 0)], interval) !== null,
  );
  const laws: readonly ILaw[] = readLaws({
    timed: heard,
    pieces,
    runs,
    bodies: living,
    owns: () => true,
    interval,
    doubt: (statement, finding) => tell(placeFinding(staging, statement, finding)),
    tell,
  });

  const usedLinks: ReadonlyMap<number, readonly number[]> = usedLinksOfLaws(
    laws,
    staging.bodies,
    living,
  );
  const reachedBodies: Set<number> = new Set(usedLinks.keys());
  for (const law of laws) {
    if (law.type === "field" || law.type === "fluid")
      for (const body of law.on) reachedBodies.add(body);
  }
  const known: AutoMoviePhysicsInfluencePreparing.IBody[] = [];
  const roots: IRootCurves[] = [];
  let size: number = 0;
  for (const body of living) {
    if (!reachedBodies.has(body)) continue;
    const { id, rig } = staging.bodies[body]!;
    const here: IPasses["tell"] = tellAt({ tell }, ["bodies", body]);
    const track = {
      timed: heard,
      pieces,
      interval: lifeOfFrames(staging, seconds, [linkFrame(body, 0)], interval)!,
      tell: here,
    };
    const before: number = findings.length;
    const root = trackFrames({
      ...track,
      frames: [linkFrame(body, 0)],
      within: null,
      name: `The root of ${id}`,
    });
    root.warnings?.forEach((warning) => here(warning));
    const clean: boolean = before === findings.length;
    const needed: readonly number[] = (usedLinks.get(body) ?? []).filter(
      (link: number): boolean => link > 0,
    );
    const linkMoves: (IRootCurves | null)[] = new Array<IRootCurves | null>(
      rig.links.length,
    ).fill(null);
    let linksFailed: boolean = false;
    if (needed.length > 0) {
      const links = trackFrames({
        ...track,
        frames: needed.map((link) => linkFrame(body, link)),
        within: linkFrame(body, 0),
        name: `A link of ${id}`,
      });
      links.warnings?.forEach((warning) => here(warning));
      if (!links.success) {
        linksFailed = true;
        links.errors.forEach((error) => here({ ...error, segments: [] }));
      } else {
        for (let i: number = 0; i < needed.length; ++i)
          linkMoves[needed[i]!] = links.value[i]!;
      }
    }
    if (!root.success)
      root.errors.forEach((error) => here({ ...error, segments: [] }));
    if (!root.success || linksFailed) continue;
    known.push(
      influencedBody(
        body,
        rig,
        massesOfLinks(staging, pieces, body, track.interval.start, timed.passes.weighRig?.(rig).masses),
        linkMoves,
      ),
    );
    roots.push(root.value[0]!);
    if (clean) rootsAt?.set(body, root.value[0]!.place);
    const reach: number = reachOf(timed.passes, rig);
    if (reach < Infinity) size = Math.max(size, reach);
  }
  if (known.length === 0)
    return answerWith({ applied: [], pushes: [], parted: [], entered: [], assumed: [], borne: [] }, findings);

  const measured: IAutoMovieStagingResult<IMeasured, IMeasured> = AutoMoviePhysicsInfluenceMeasuring.measure(
    {
      bodies: known,
      roots,
      laws,
      gravity,
      interval,
      tolerance: distance / (size === 0 ? SIZE_WITHOUT_REACH : size),
    },
  );
  const statements: ReadonlySet<number> = new Set(
    laws.map(({ statement }) => statement),
  );
  // Physics tells what is wrong in words. One statement or one body alone is its place.
  for (const finding of findingsOf(measured)) {
    const plain: IPasses.IFinding = { ...finding, segments: [] };
    if (statements.size === 1)
      tell(placeFinding(staging, laws[0]!.statement, plain));
    else tell({ ...plain, segments: known.length === 1 ? ["bodies", known[0]!.body] : ["bodies"] });
  }
  return answerWith(measured.value, findings);
}
type IMeasured = AutoMoviePhysicsInfluenceMeasuring.IMeasured;

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;
